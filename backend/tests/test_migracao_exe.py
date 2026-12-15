"""
LOJA-03 (P-198/P-199): cópia dos dados do Kami do .exe pro Kami Desktop.

As condições que o teste prova: só com o Kami antigo fechado; uma vez só;
nunca por cima de dados do Kami Desktop; falha no meio não deixa nada pela
metade (e dá pra tentar de novo); o original nunca muda; as senhas salvas
(chave no cofre) e o banco cifrado continuam abrindo.
"""
import hashlib
import os
import re
import sqlite3
import uuid

import pytest
from cryptography.fernet import Fernet

from app import cifra, crypto, database, migracao_exe, pin


def _hashes(pasta):
    return {
        str(p.relative_to(pasta)): hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(pasta.rglob("*"))
        if p.is_file()
    }


def _nome_antigo(prefixo, pasta):
    return prefixo + hashlib.sha256(str(pasta.resolve()).encode("utf-8")).hexdigest()[:16]


@pytest.fixture()
def cenario(tmp_path, monkeypatch, cofre_de_teste):
    """Um Kami do .exe com dados em `antiga` e o Kami Desktop vazio em `nova`."""
    antiga = tmp_path / "Roaming" / "kami"
    nova = tmp_path / "Packages" / "LocalState" / "kami"
    antiga.mkdir(parents=True)
    nova.mkdir(parents=True)

    # o banco do Kami antigo, de verdade (schema + seeds), com uma nota dele
    monkeypatch.setattr(database, "DB_PATH", antiga / "kami.db")
    database.init_db()
    conn = sqlite3.connect(antiga / "kami.db")
    conn.execute(
        "INSERT INTO notas (id, titulo, conteudo, criada_em, atualizada_em) VALUES (?, ?, '', '2026-12-14', '2026-12-14')",
        (str(uuid.uuid4()), "nota do kami antigo"),
    )
    conn.commit()
    conn.close()
    (antiga / "backups").mkdir()
    (antiga / "backups" / "kami-semanal-20261201.db").write_bytes((antiga / "kami.db").read_bytes())
    (antiga / "kami-antes-de-atualizar-20261130.db").write_bytes(b"copia")
    (antiga / "pin.json").write_text('{"ativo": true}', encoding="utf-8")
    (antiga / "janela.json").write_text('{"bandeja": true}', encoding="utf-8")
    (antiga / ".secret_key_no_cofre").write_text("no cofre\n", encoding="utf-8")
    (antiga / "kami-backend.log").write_text("log", encoding="utf-8")
    (antiga / "backend_port.txt").write_text("1234", encoding="utf-8")
    chave = Fernet.generate_key()
    cofre_de_teste.store[("kami", _nome_antigo("chave-dos-segredos-", antiga))] = chave.decode("ascii")

    # agora o backend é o do Kami Desktop
    monkeypatch.setenv("KAMI_CANAL", "loja")
    monkeypatch.setenv("KAMI_ORIGEM_EXE", str(antiga))
    monkeypatch.setattr(database, "DB_PATH", nova / "kami.db")
    monkeypatch.setattr(crypto, "KEY_PATH", nova / ".secret_key")
    monkeypatch.setattr(crypto, "MARKER_PATH", nova / ".secret_key_no_cofre")
    monkeypatch.setattr(pin, "PIN_PATH", nova / "pin.json")
    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: False)
    crypto.recarregar()
    migracao_exe._resetar_para_testes()
    yield {"antiga": antiga, "nova": nova, "chave": chave, "cofre": cofre_de_teste, "antes": _hashes(antiga)}
    migracao_exe._resetar_para_testes()
    crypto.recarregar()


def _notas(db):
    conn = sqlite3.connect(db)
    try:
        return [r[0] for r in conn.execute("SELECT titulo FROM notas")]
    finally:
        conn.close()


def test_copia_tudo_na_primeira_abertura_e_o_original_fica_intacto(cenario):
    antiga, nova = cenario["antiga"], cenario["nova"]
    assert migracao_exe.ao_iniciar() is False  # não ficou pendente: copiou
    assert "nota do kami antigo" in _notas(nova / "kami.db")
    assert (nova / "backups" / "kami-semanal-20261201.db").exists()
    assert (nova / "kami-antes-de-atualizar-20261130.db").read_bytes() == b"copia"
    assert (nova / "pin.json").exists() and (nova / "janela.json").exists()
    # o que não vem
    assert not (nova / "kami-backend.log").exists() and not (nova / "backend_port.txt").exists()
    assert not (nova.parent / migracao_exe.PASTA_TEMPORARIA).exists()
    assert migracao_exe.ler_estado()["estado"] == "feita"
    # o original: nem um byte mudou, nada novo
    assert _hashes(antiga) == cenario["antes"]

    # o Kami Desktop passa a usar a própria cópia: o que ele grava não vai pro antigo
    conn = sqlite3.connect(nova / "kami.db")
    conn.execute("INSERT INTO notas (id, titulo, conteudo, criada_em, atualizada_em) VALUES ('x', 'nota do kami desktop', '', 'a', 'a')")
    conn.commit()
    conn.close()
    assert "nota do kami desktop" not in _notas(antiga / "kami.db")
    assert _hashes(antiga) == cenario["antes"]


def test_a_chave_das_senhas_vem_com_o_nome_do_kami_desktop(cenario):
    migracao_exe.ao_iniciar()
    cofre = cenario["cofre"].store
    nova_entrada = crypto.entrada_da_pasta(cenario["nova"])
    assert nova_entrada.startswith("chave-dos-segredos-loja-")
    assert cofre[("kami", nova_entrada)] == cenario["chave"].decode("ascii")
    # a do Kami antigo continua lá (ele segue funcionando)
    assert ("kami", _nome_antigo("chave-dos-segredos-", cenario["antiga"])) in cofre
    # e uma senha cifrada pelo Kami antigo abre no Kami Desktop
    token = Fernet(cenario["chave"]).encrypt(b"senha-do-imap").decode()
    assert crypto.decrypt_password(token) == "senha-do-imap"
    assert crypto.estado_da_chave()["local"] == crypto.LOCAL_COFRE


def test_o_desinstalador_do_exe_nao_reconhece_a_chave_do_kami_desktop(cenario):
    """hooks.nsh apaga, com "remover dados", toda `chave-dos-segredos-<16 hex>`."""
    regra_do_nsis = re.compile(r"chave-dos-segredos-[0-9a-f]{16}\s*$")
    assert not regra_do_nsis.search(crypto.entrada_da_pasta(cenario["nova"]))
    assert regra_do_nsis.search(crypto.entrada_da_pasta(cenario["antiga"], loja=False))


def test_com_o_kami_antigo_aberto_espera_e_depois_copia(cenario, monkeypatch):
    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: True)
    assert migracao_exe.ao_iniciar() is True
    assert migracao_exe.estado()["motivo"] == "antigo_aberto"
    assert not (cenario["nova"] / "kami.db").exists()
    assert _hashes(cenario["antiga"]) == cenario["antes"]
    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: False)
    assert migracao_exe.tentar()["pendente"] is False
    assert "nota do kami antigo" in _notas(cenario["nova"] / "kami.db")


def test_falha_no_meio_nao_deixa_nada_pela_metade_e_da_pra_tentar_de_novo(cenario, monkeypatch):
    nova = cenario["nova"]
    original = migracao_exe._mover
    chamadas = []

    def mover_e_quebrar(item, alvo):
        chamadas.append(item.name)
        if len(chamadas) == 3:
            raise OSError("disco cheio")
        original(item, alvo)

    monkeypatch.setattr(migracao_exe, "_mover", mover_e_quebrar)
    assert migracao_exe.ao_iniciar() is True
    estado = migracao_exe.estado()
    assert estado["motivo"] == "falhou" and "disco cheio" in estado["erro"]
    # nada do que entrou ficou: nem banco, nem PIN, nem cópias, nem a chave nova
    sobrou = {p.name for p in nova.iterdir()}
    assert sobrou <= {migracao_exe.ARQUIVO_ESTADO}, sobrou
    assert not any("loja" in u for (_s, u) in cenario["cofre"].store)
    assert not (nova.parent / migracao_exe.PASTA_TEMPORARIA).exists()
    assert _hashes(cenario["antiga"]) == cenario["antes"]

    monkeypatch.setattr(migracao_exe, "_mover", original)
    assert migracao_exe.tentar()["pendente"] is False
    assert "nota do kami antigo" in _notas(nova / "kami.db")


def test_banco_corrompido_na_origem_nao_e_usado(cenario):
    (cenario["antiga"] / "kami.db").write_bytes(b"SQLite format 3\x00" + b"\x00" * 200)
    assert migracao_exe.ao_iniciar() is True
    assert migracao_exe.estado()["motivo"] == "falhou"
    assert not (cenario["nova"] / "kami.db").exists()


def test_nunca_copia_por_cima_do_que_o_kami_desktop_ja_tem(cenario):
    nova = cenario["nova"]
    database.init_db()  # o Kami Desktop já foi usado
    antes = (nova / "kami.db").read_bytes()
    assert migracao_exe.ao_iniciar() is False
    assert (nova / "kami.db").read_bytes() == antes
    assert "nota do kami antigo" not in _notas(nova / "kami.db")
    assert migracao_exe.ler_estado()["estado"] == "ignorada"


def test_uma_vez_so(cenario):
    nova = cenario["nova"]
    migracao_exe.ao_iniciar()
    assert migracao_exe.ler_estado()["estado"] == "feita"
    # mesmo sem o banco depois (apagado à mão), a cópia não acontece de novo
    (nova / "kami.db").unlink()
    assert migracao_exe.ao_iniciar() is False
    assert not (nova / "kami.db").exists()


def test_comecar_do_zero_nao_pergunta_mais(cenario, monkeypatch):
    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: True)
    assert migracao_exe.ao_iniciar() is True
    migracao_exe.recusar()
    assert migracao_exe.pendente() is False
    assert migracao_exe.ler_estado()["estado"] == "recusada"
    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: False)
    assert migracao_exe.ao_iniciar() is False
    assert not (cenario["nova"] / "kami.db").exists()


def test_sem_kami_antigo_comeca_do_zero(cenario):
    (cenario["antiga"] / "kami.db").unlink()
    assert migracao_exe.ao_iniciar() is False
    assert migracao_exe.ler_estado() == {}


def test_fora_do_kami_desktop_nao_faz_nada(cenario, monkeypatch):
    monkeypatch.delenv("KAMI_CANAL")
    assert migracao_exe.ao_iniciar() is False
    assert not (cenario["nova"] / "kami.db").exists()


@pytest.mark.skipif(not cifra.biblioteca_ok(), reason="sem SQLCipher nesta máquina")
def test_banco_cifrado_vem_com_a_chave_dele(cenario):
    antiga, nova = cenario["antiga"], cenario["nova"]
    hexa = os.urandom(32).hex()
    cifrada = antiga / "cifrado.db"
    cifra.exportar(antiga / "kami.db", None, cifrada, hexa)
    os.replace(cifrada, antiga / "kami.db")
    cenario["cofre"].store[("kami", _nome_antigo("chave-do-banco-", antiga))] = hexa

    assert migracao_exe.ao_iniciar() is False
    nova_entrada = cifra._entrada(nova / "kami.db")
    assert nova_entrada.startswith("chave-do-banco-loja-")
    assert cenario["cofre"].store[("kami", nova_entrada)] == hexa
    conn = cifra.conectar_banco(nova / "kami.db")
    try:
        assert "nota do kami antigo" in [r[0] for r in conn.execute("SELECT titulo FROM notas")]
    finally:
        conn.close()


@pytest.mark.skipif(not cifra.biblioteca_ok(), reason="sem SQLCipher nesta máquina")
def test_banco_cifrado_sem_a_chave_no_cofre_nao_e_copiado(cenario):
    antiga = cenario["antiga"]
    cifrada = antiga / "cifrado.db"
    cifra.exportar(antiga / "kami.db", None, cifrada, os.urandom(32).hex())
    os.replace(cifrada, antiga / "kami.db")
    assert migracao_exe.ao_iniciar() is True
    assert "chave" in migracao_exe.estado()["erro"]
    assert not (cenario["nova"] / "kami.db").exists()


# ── pela API ────────────────────────────────────────────────────────────

def test_pendente_tranca_a_api_menos_a_tela_da_copia(client):
    migracao_exe._pendente = {"motivo": "antigo_aberto"}
    try:
        r = client.get("/api/perfil")
        assert r.status_code == 423 and r.json()["codigo"] == "migracao_pendente"
        assert client.get("/health").status_code == 200
        estado = client.get("/api/sistema/migracao-exe").json()
        assert estado["pendente"] is True and estado["motivo"] == "antigo_aberto"
    finally:
        migracao_exe._resetar_para_testes()


def test_tentar_pela_api_copia_e_abre_o_banco(cenario, monkeypatch):
    from fastapi.testclient import TestClient

    from app.main import app

    monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: True)
    with TestClient(app) as c:  # a subida tenta, e o antigo está aberto
        assert c.get("/api/perfil").status_code == 423
        assert c.post("/api/sistema/migracao-exe/tentar").json()["motivo"] == "antigo_aberto"
        monkeypatch.setattr(migracao_exe, "kami_antigo_aberto", lambda: False)
        estado = c.post("/api/sistema/migracao-exe/tentar").json()
        assert estado["pendente"] is False and estado["estado"] == "feita"
        # o PIN veio junto: o app passa a pedir o PIN do Kami antigo
        r = c.get("/api/perfil")
        assert r.status_code in (200, 423)
        assert "nota do kami antigo" in _notas(cenario["nova"] / "kami.db")


def test_boas_vindas_do_kami_desktop_uma_vez(cenario):
    migracao_exe.ao_iniciar()
    assert migracao_exe.estado()["boas_vindas_vista"] is False
    migracao_exe.marcar_boas_vindas()
    assert migracao_exe.estado()["boas_vindas_vista"] is True
    assert migracao_exe.ler_estado()["estado"] == "feita"
