"""
Cópia dos dados do Kami do `.exe` pro Kami Desktop da Microsoft Store
(LOJA-03, P-198/P-199).

Quem já usa o Kami instalado pelo `.exe` tem tudo em `%APPDATA%\\kami`. O
Kami Desktop (pacote MSIX) tem a pasta dele (`LocalState\\kami`, ver
src-tauri/src/pacote.rs) e, na primeira abertura, COPIA os dados de lá —
o original nunca é alterado: só é lido (cópia de arquivo, sem abrir o
banco de lá), e o Windows mantém o Kami do `.exe` funcionando como antes.

As condições combinadas (P-198):
- só com o Kami antigo FECHADO (nenhum kami.exe / kami-backend.exe fora do
  pacote rodando) — com ele aberto o banco poderia estar no meio de uma
  escrita;
- uma vez só (`migracao-exe.json` na pasta nova guarda "feita",
  "ignorada" ou "recusada");
- nunca por cima de dados que o Kami Desktop já tenha: existindo o
  `kami.db` na pasta nova, não copia (e marca "ignorada");
- cópia que falha no meio não é usada: tudo vai primeiro pra uma pasta
  ao lado (`kami-migracao`), o banco é conferido lá (integridade e, se
  cifrado, a chave), as chaves do cofre são copiadas com o nome novo, e
  só no fim os arquivos entram na pasta de dados — o `kami.db` por
  último, numa troca só. Antes disso não há `kami.db`, e a próxima
  tentativa começa do zero.

Enquanto a cópia não acontece (Kami antigo aberto ou falha), o backend
sobe SEM banco (`pendente()`): pin.py devolve 423 "migracao_pendente" a
tudo, menos às rotas desta tela, e o frontend mostra "feche o kami
antigo e tente de novo" (components/lock-screen.js). "Começar do zero"
marca "recusada" e abre um banco novo.

O que vem: o banco, as cópias automáticas, as cópias de antes de
atualizar/migrar (`kami-*.db`), o PIN, as preferências da janela e a chave
das senhas salvas (no cofre, copiada pro nome do Kami Desktop; ou o
arquivo `.secret_key`, se o sistema não tinha cofre). A chave do banco
cifrado (SEG-08) também. Não vem: log, porta, ícones da cor (refeitos) e
a marca de "Ollama instalado pelo Kami" (quem instalou foi o outro).
"""
from __future__ import annotations

import datetime
import hashlib
import json
import logging
import os
import shutil
import sys
from pathlib import Path

from app import cifra, crypto, database, pin

logger = logging.getLogger(__name__)

ARQUIVO_ESTADO = "migracao-exe.json"
PASTA_TEMPORARIA = "kami-migracao"
# estados que encerram a cópia de vez
FINAIS = {"feita", "ignorada", "recusada"}

_pendente: dict | None = None


class FalhaNaCopia(Exception):
    pass


# ── onde ───────────────────────────────────────────────────────────────

def ativa() -> bool:
    """Só no Kami Desktop, que sabe onde mora o Kami do `.exe`."""
    return crypto.da_loja() and bool(os.environ.get("KAMI_ORIGEM_EXE"))


def origem() -> Path:
    return Path(os.environ.get("KAMI_ORIGEM_EXE", ""))


def _destino() -> Path:
    return database.DB_PATH.parent


def _arquivo_estado() -> Path:
    return _destino() / ARQUIVO_ESTADO


def ler_estado() -> dict:
    try:
        return json.loads(_arquivo_estado().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _gravar_estado(**campos) -> None:
    estado = {**ler_estado(), **campos}
    _destino().mkdir(parents=True, exist_ok=True)
    tmp = _arquivo_estado().with_suffix(".tmp")
    tmp.write_text(json.dumps(estado, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, _arquivo_estado())


# ── o Kami do .exe está aberto? ────────────────────────────────────────

def _caminhos_dos_processos() -> list[str]:
    """Caminho do executável de cada processo visível (Windows)."""
    import ctypes
    from ctypes import wintypes

    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    pids = (wintypes.DWORD * 4096)()
    usados = wintypes.DWORD()
    if not kernel32.K32EnumProcesses(ctypes.byref(pids), ctypes.sizeof(pids), ctypes.byref(usados)):
        raise OSError(ctypes.get_last_error(), "EnumProcesses falhou")
    caminhos = []
    for pid in pids[: usados.value // ctypes.sizeof(wintypes.DWORD)]:
        h = kernel32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not h:
            continue
        try:
            buf = ctypes.create_unicode_buffer(1024)
            tamanho = wintypes.DWORD(len(buf))
            if kernel32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(tamanho)):
                caminhos.append(buf.value)
        finally:
            kernel32.CloseHandle(h)
    return caminhos


def kami_antigo_aberto() -> bool:
    """Algum kami.exe / kami-backend.exe FORA do pacote (o do .exe) rodando."""
    if sys.platform != "win32":
        return False
    try:
        caminhos = _caminhos_dos_processos()
    except OSError:
        logger.exception("não deu pra listar os processos; a cópia espera, por garantia")
        return True
    for caminho in caminhos:
        baixo = caminho.lower()
        if os.path.basename(baixo) in {"kami.exe", "kami-backend.exe"} and "\\windowsapps\\" not in baixo:
            return True
    return False


# ── cofre ──────────────────────────────────────────────────────────────

def _cofre():
    backend, _motivo = crypto._abrir_cofre()
    return backend


def _candidatos(pasta: Path) -> list[str]:
    """Jeitos de escrever o caminho da pasta antiga: o Kami do .exe fez o
    hash com o caminho resolvido de FORA do pacote."""
    vistos = []
    for c in (str(pasta), os.path.realpath(pasta), str(pasta.resolve())):
        if c not in vistos:
            vistos.append(c)
    return vistos


def _ler_chave_antiga(backend, nome) -> str | None:
    """`nome(caminho)` → nome da entrada; tenta cada jeito de escrever o caminho."""
    if backend is None:
        return None
    for caminho in _candidatos(origem()):
        try:
            valor = backend.get_password(crypto.KEYRING_SERVICE, nome(caminho))
        except Exception:  # noqa: BLE001 — cofre que falha = sem a chave
            logger.exception("o cofre não respondeu ao ler a chave do Kami antigo")
            return None
        if valor:
            return valor
    return None


def _nome_chave_banco_antiga(caminho: str) -> str:
    """O nome que cifra._entrada deu à chave do banco no Kami do .exe."""
    return "chave-do-banco-" + hashlib.sha256(caminho.encode("utf-8")).hexdigest()[:16]


def _gravar_no_cofre(backend, entrada: str, valor: str) -> None:
    backend.set_password(crypto.KEYRING_SERVICE, entrada, valor)
    if backend.get_password(crypto.KEYRING_SERVICE, entrada) != valor:
        raise FalhaNaCopia("o cofre do sistema não guardou a chave copiada")


# ── a cópia ────────────────────────────────────────────────────────────

def _conferir_banco(caminho: Path, cifrado: bool, chave: str | None) -> None:
    """Integridade + checkpoint (o -wal vira parte do arquivo) na cópia."""
    conn = cifra.conectar(caminho, cifrado, chave)
    try:
        resultado = conn.execute("PRAGMA quick_check").fetchone()[0]
        if resultado != "ok":
            raise FalhaNaCopia(f"o banco copiado não passou na conferência ({resultado})")
        if conn.execute("SELECT count(*) FROM sqlite_master WHERE type = 'table'").fetchone()[0] == 0:
            raise FalhaNaCopia("o banco copiado está vazio")
        conn.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    finally:
        conn.close()
    for sufixo in ("-wal", "-shm"):
        Path(str(caminho) + sufixo).unlink(missing_ok=True)


def _mover(item: Path, alvo: Path) -> None:
    alvo.parent.mkdir(parents=True, exist_ok=True)
    if item.is_dir():
        if alvo.exists():
            shutil.rmtree(alvo)
        shutil.move(str(item), str(alvo))
    else:
        os.replace(item, alvo)


def _copiar() -> None:
    antiga = origem()
    destino = _destino()
    temporaria = destino.parent / PASTA_TEMPORARIA
    shutil.rmtree(temporaria, ignore_errors=True)
    temporaria.mkdir(parents=True)
    backend = _cofre()
    gravadas: list[str] = []
    movidos: list[Path] = []
    try:
        # 1. arquivos (só leitura na pasta antiga)
        shutil.copy2(antiga / "kami.db", temporaria / "kami.db")
        if (antiga / "kami.db-wal").is_file():
            shutil.copy2(antiga / "kami.db-wal", temporaria / "kami.db-wal")
        soltos = [".secret_key", ".secret_key_no_cofre", "pin.json", "janela.json"]
        soltos += [p.name for p in antiga.glob("kami-*.db")]
        for nome in soltos:
            if (antiga / nome).is_file():
                shutil.copy2(antiga / nome, temporaria / nome)
        if (antiga / database.BACKUPS_DIR_NAME).is_dir():
            shutil.copytree(antiga / database.BACKUPS_DIR_NAME, temporaria / database.BACKUPS_DIR_NAME)

        # 2. o banco: cifrado precisa da chave do Kami antigo
        cifrado = cifra.arquivo_cifrado(temporaria / "kami.db")
        chave_banco = None
        if cifrado:
            chave_banco = _ler_chave_antiga(backend, _nome_chave_banco_antiga)
            if not chave_banco:
                raise FalhaNaCopia("o banco do kami antigo é cifrado e a chave dele não está no cofre")
        _conferir_banco(temporaria / "kami.db", cifrado, chave_banco)

        # 3. as chaves no cofre, com o nome do Kami Desktop
        chave_segredos = _ler_chave_antiga(backend, lambda c: crypto.entrada_da_pasta(c, loja=False))
        if chave_segredos:
            entrada = crypto.entrada_da_pasta(crypto.KEY_PATH.parent)
            _gravar_no_cofre(backend, entrada, chave_segredos)
            gravadas.append(entrada)
        elif (temporaria / ".secret_key_no_cofre").exists():
            # o Kami antigo também não a tinha (cofre perdido): copia o
            # estado como está — configurações › segurança explica
            logger.warning("a chave das senhas do Kami antigo não está no cofre; as senhas salvas não vêm")
        if chave_banco:
            entrada = cifra._entrada(database.DB_PATH)
            _gravar_no_cofre(backend, entrada, chave_banco)
            gravadas.append(entrada)

        # 4. pra dentro: tudo, o banco por último (antes dele, nada conta)
        destinos = {
            ".secret_key": crypto.KEY_PATH,
            ".secret_key_no_cofre": crypto.MARKER_PATH,
            "pin.json": pin.PIN_PATH,
            database.BACKUPS_DIR_NAME: database.backups_dir(),
        }
        for item in sorted(temporaria.iterdir()):
            if item.name != "kami.db":
                alvo = destinos.get(item.name, destino / item.name)
                _mover(item, alvo)
                movidos.append(alvo)
        os.replace(temporaria / "kami.db", database.DB_PATH)
    except Exception:
        # nada pela metade: sem o banco, o que já entrou sai (um PIN ou o
        # marcador do cofre sem o banco deles atrapalhariam um "começar do zero")
        for alvo in movidos:
            if alvo.is_dir():
                shutil.rmtree(alvo, ignore_errors=True)
            else:
                alvo.unlink(missing_ok=True)
        for entrada in gravadas:
            try:
                backend.delete_password(crypto.KEYRING_SERVICE, entrada)
            except Exception:  # noqa: BLE001
                pass
        raise
    finally:
        shutil.rmtree(temporaria, ignore_errors=True)
    crypto.recarregar()
    cifra.esquecer(database.DB_PATH)


# ── o que o resto do backend usa ───────────────────────────────────────

def pendente() -> bool:
    return _pendente is not None


def estado() -> dict:
    salvo = ler_estado()
    return {
        "ativa": ativa(),
        "pendente": pendente(),
        "motivo": (_pendente or {}).get("motivo"),
        "erro": (_pendente or {}).get("erro"),
        "estado": salvo.get("estado"),
        "boas_vindas_vista": bool(salvo.get("boas_vindas_vista")),
    }


def tentar() -> dict:
    """Uma tentativa de cópia. Devolve o estado (pendente ou não)."""
    global _pendente
    if database.DB_PATH.exists():
        # nunca por cima do que o Kami Desktop já tem
        _pendente = None
        if ler_estado().get("estado") not in FINAIS:
            _gravar_estado(estado="ignorada", em=_agora(), motivo="o kami desktop já tinha dados")
        return estado()
    if kami_antigo_aberto():
        _pendente = {"motivo": "antigo_aberto"}
        return estado()
    try:
        _copiar()
    except Exception as exc:  # noqa: BLE001 — qualquer falha: nada pela metade, tenta de novo
        logger.exception("a cópia dos dados do Kami antigo falhou")
        Path(str(database.DB_PATH)).unlink(missing_ok=True)
        _pendente = {"motivo": "falhou", "erro": str(exc) or type(exc).__name__}
        return estado()
    _pendente = None
    _gravar_estado(estado="feita", em=_agora(), origem=str(origem()))
    logger.info("dados do Kami do .exe copiados de %s", origem())
    return estado()


def recusar() -> dict:
    """'Começar do zero': não copia, e a pergunta não volta."""
    global _pendente
    _pendente = None
    _gravar_estado(estado="recusada", em=_agora())
    return estado()


def marcar_boas_vindas() -> dict:
    _gravar_estado(boas_vindas_vista=True)
    return estado()


def ao_iniciar() -> bool:
    """Chamado antes de abrir o banco. True = pendente (o banco NÃO abre)."""
    global _pendente
    _pendente = None
    if not ativa() or ler_estado().get("estado") in FINAIS:
        return False
    if database.DB_PATH.exists():
        return tentar()["pendente"]  # marca "ignorada"
    if not (origem() / "kami.db").is_file():
        return False  # nada pra copiar: o Kami Desktop começa do zero
    return tentar()["pendente"]


def _agora() -> str:
    return datetime.datetime.now().isoformat(timespec="seconds")


def _resetar_para_testes() -> None:
    global _pendente
    _pendente = None
