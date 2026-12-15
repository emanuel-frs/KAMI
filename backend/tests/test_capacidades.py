"""
Superfície do app Tauri (SEG-04 — regra SEG-23): o que a janela pode
fazer fica fixado aqui. Liberar uma permissão nova, um comando Rust novo
ou afrouxar a CSP passa a ser uma mudança consciente — quebra este teste
e pede pra atualizar a lista (e o SECURITY.md).
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TAURI = ROOT / "src-tauri"


def test_seg_23_window_permissions_are_the_minimum_the_app_uses():
    cap = json.loads((TAURI / "capabilities" / "default.json").read_text(encoding="utf-8"))
    nomes = sorted(p if isinstance(p, str) else p["identifier"] for p in cap["permissions"])
    assert nomes == [
        "core:default",
        "core:webview:allow-set-webview-zoom",  # EST-03: Ctrl+/−/0 e configurações › aparência
        "core:window:allow-close",
        "core:window:allow-minimize",
        "core:window:allow-start-dragging",
        "core:window:allow-toggle-maximize",
        "dialog:allow-open",  # CONF-08: só o seletor de pasta; devolve o caminho, não lê nem grava nada
        "notification:default",
        "opener:allow-open-url",
    ]
    assert not [n for n in nomes if n.startswith(("shell:", "fs:", "process:", "http:"))]
    opener = next(p for p in cap["permissions"] if isinstance(p, dict) and p["identifier"] == "opener:allow-open-url")
    # nada de file:// ou esquemas do sistema; EST-01: mailto só pro endereço
    # do relato (abre o programa de e-mail preenchido — quem envia é a pessoa)
    assert sorted(u["url"] for u in opener["allow"]) == ["http://*", "https://*", "mailto:kami.feedback@gmail.com*"]


def test_seg_23_csp_runs_only_the_apps_own_code_and_talks_only_to_the_local_backend():
    conf = json.loads((TAURI / "tauri.conf.json").read_text(encoding="utf-8"))
    csp = dict(
        (partes[0], partes[1:])
        for partes in (d.split() for d in conf["app"]["security"]["csp"].split(";") if d.strip())
    )
    assert csp["default-src"] == ["'self'"]
    assert "script-src" not in csp  # cai no default-src 'self': sem inline, sem eval
    assert csp["connect-src"] == ["'self'", "http://127.0.0.1:*"]
    assert not any("unsafe-eval" in v for vals in csp.values() for v in vals)
    # EST-05: as três que não caem no default-src
    assert csp["object-src"] == ["'none'"] and csp["base-uri"] == ["'none'"] and csp["form-action"] == ["'self'"]


def test_seg_23_rust_commands_exposed_to_the_window_are_known():
    main_rs = (TAURI / "src" / "main.rs").read_text(encoding="utf-8")
    bloco = re.search(r"generate_handler!\[(.*?)\]", main_rs, re.S).group(1)
    comandos = sorted(c.strip() for c in bloco.split(",") if c.strip())
    # ORG-05: janela_* = bandeja/iniciar com o sistema (só ligam/desligam as
    # duas opções da máquina e saem do app — src-tauri/src/janela.rs)
    # DIST-01: atualizacao_* = procurar (só consulta o latest.json) e
    # instalar a versão encontrada, com a assinatura conferida pela chave
    # embutida (src-tauri/src/atualizacao.rs) — o plugin do updater não tem
    # permissão nenhuma na janela
    assert comandos == [
        "atualizacao::atualizacao_instalar", "atualizacao::atualizacao_procurar",
        "get_backend_port", "get_backend_token", "icone_tema::aplicar_icone_tema",
        "janela::janela_definir", "janela::janela_preferencias", "janela::janela_sair",
        # I18N-01: os textos do menu da bandeja no idioma do app (só textos)
        "janela::janela_textos_bandeja",
        # DIST-03: remover tudo do Kami deste computador (só depois da
        # confirmação dupla na tela; não recebe caminho nenhum — apaga a
        # pasta de dados do próprio app, src-tauri/src/limpeza.rs)
        "limpeza::remover_tudo_do_computador",
        "open_log_folder",
        # LOJA-02: só diz se este é o Kami Desktop, da Microsoft Store (sem
        # argumento, sem efeito — src-tauri/src/pacote.rs)
        "pacote::app_canal",
        "restart_backend",
    ]
