"""
A sincronização do e-mail não pode marcar nada como lido no servidor.

Servidor IMAP falso de verdade (socket, protocolo em texto) que segue a
regra do RFC 3501: buscar o corpo (RFC822 ou BODY[]) numa caixa aberta
com SELECT põe \\Seen na mensagem; com EXAMINE (caixa só leitura) ou com
BODY.PEEK[], não. Até a 2.1.1 o Kami abria com SELECT e pedia RFC822 —
a cada 5 minutos, as 20 mensagens mais recentes viravam "lidas" também no
webmail e no celular da pessoa.
"""

import imaplib
import re
import socket
import threading
from email.message import EmailMessage

import pytest


def _mensagem(assunto: str) -> bytes:
    m = EmailMessage()
    m["Subject"] = assunto
    m["From"] = "alguem@exemplo.com"
    m["To"] = "voce@exemplo.com"
    m["Date"] = "Mon, 14 Dec 2026 10:00:00 -0300"
    m["Message-ID"] = f"<{assunto}@exemplo.com>"
    m.set_content(f"corpo de {assunto}")
    return bytes(m)


class ServidorImapFalso:
    def __init__(self, mensagens: list[bytes]):
        self.mensagens = mensagens
        self.flags = [set() for _ in mensagens]
        self.comandos: list[str] = []
        self.sock = socket.socket()
        self.sock.bind(("127.0.0.1", 0))
        self.sock.listen(1)
        self.porta = self.sock.getsockname()[1]
        self.thread = threading.Thread(target=self._atender, daemon=True)
        self.thread.start()

    def _atender(self):
        conn, _ = self.sock.accept()
        arq = conn.makefile("rb")
        enviar = conn.sendall
        enviar(b"* OK [CAPABILITY IMAP4rev1] servidor falso pronto\r\n")
        so_leitura = None
        while True:
            linha = arq.readline()
            if not linha:
                break
            tag, cmd, *resto = linha.decode().rstrip("\r\n").split(" ", 2)
            cmd = cmd.upper()
            args = resto[0] if resto else ""
            self.comandos.append(f"{cmd} {args}".strip())
            if cmd == "CAPABILITY":
                enviar(b"* CAPABILITY IMAP4rev1\r\n" + f"{tag} OK feito\r\n".encode())
            elif cmd == "LOGIN":
                enviar(f"{tag} OK logado\r\n".encode())
            elif cmd in ("SELECT", "EXAMINE"):
                so_leitura = cmd == "EXAMINE"
                modo = "READ-ONLY" if so_leitura else "READ-WRITE"
                enviar(f"* {len(self.mensagens)} EXISTS\r\n* 0 RECENT\r\n{tag} OK [{modo}] pronto\r\n".encode())
            elif cmd == "SEARCH":
                ids = " ".join(str(i) for i in range(1, len(self.mensagens) + 1))
                enviar(f"* SEARCH {ids}\r\n{tag} OK feito\r\n".encode())
            elif cmd == "FETCH":
                num, itens = args.split(" ", 1)
                i = int(num) - 1
                corpo = self.mensagens[i]
                espia = "BODY.PEEK[]" in itens.upper()
                if not so_leitura and not espia and re.search(r"RFC822|BODY\[\]", itens.upper()):
                    self.flags[i].add("\\Seen")
                gm = "X-GM-MSGID 42 " if "X-GM-MSGID" in itens.upper() else ""
                enviar(f"* {num} FETCH ({gm}BODY[] {{{len(corpo)}}}\r\n".encode() + corpo + b")\r\n" + f"{tag} OK feito\r\n".encode())
            elif cmd == "LOGOUT":
                enviar(b"* BYE\r\n" + f"{tag} OK feito\r\n".encode())
                break
            else:
                enviar(f"{tag} BAD comando desconhecido\r\n".encode())
        conn.close()
        self.sock.close()


@pytest.mark.parametrize("host", ["mail.empresa.com", "imap.gmail.com"])
def test_sincronizar_nao_marca_nada_como_lido_no_servidor(client, isolated_fernet_key, monkeypatch, host):
    servidor = ServidorImapFalso([_mensagem("primeira"), _mensagem("segunda"), _mensagem("terceira")])
    # IMAP4_SSL → o mesmo protocolo sem TLS, no servidor falso
    monkeypatch.setattr(
        "app.routers.organizacao.imaplib.IMAP4_SSL",
        lambda _host, _porta: imaplib.IMAP4("127.0.0.1", servidor.porta),
    )
    conta = client.post(
        "/api/organizacao/email-accounts",
        json={"label": "t", "imap_host": host, "imap_port": 993, "username": "eu", "app_password": "x"},
    ).json()

    resp = client.post(f"/api/organizacao/email-accounts/{conta['id']}/sync")
    servidor.thread.join(timeout=5)

    assert resp.status_code == 200, (resp.json(), servidor.comandos)
    assert resp.json()["new_messages"] == 3
    assert {e["subject"] for e in client.get("/api/organizacao/email-cache").json()} == {"primeira", "segunda", "terceira"}
    assert servidor.flags == [set(), set(), set()], f"o Kami marcou mensagens como lidas no servidor: {servidor.comandos}"
    assert any(c.startswith("EXAMINE") for c in servidor.comandos), servidor.comandos
    assert not any(c.startswith("SELECT") for c in servidor.comandos)
