"""
DIST-01: scripts/gerar_latest_json.py, o latest.json que o app consulta pra
avisar de versão nova (rodado pelo release.yml).
"""
import importlib.util
import json
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "gerar_latest_json.py"


def _script():
    spec = importlib.util.spec_from_file_location("gerar_latest_json", SCRIPT)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


CHANGELOG = """# Changelog

## [1.15.0] - 2026-11-01

### Adicionado
- idioma: 10 línguas.

## [1.14.0] - 2026-10-25

- aviso de versão nova.

[1.15.0]: https://github.com/emanuel-frs/KAMI/releases/tag/v1.15.0
"""


def test_notas_sao_so_a_secao_da_versao():
    g = _script()
    assert g.notas_da_versao(CHANGELOG, "1.15.0") == "### Adicionado\n- idioma: 10 línguas."
    assert g.notas_da_versao(CHANGELOG, "1.14.0") == "- aviso de versão nova."
    assert g.notas_da_versao(CHANGELOG, "9.9.9") == ""


def test_latest_json_no_formato_do_updater(tmp_path, capsys):
    g = _script()
    (tmp_path / "a.sig").write_text("assinatura-appimage\n", encoding="utf-8")
    (tmp_path / "w.sig").write_text("assinatura-windows", encoding="utf-8")
    (tmp_path / "CHANGELOG.md").write_text(CHANGELOG, encoding="utf-8")
    g.main([
        "--versao", "1.15.0",
        "--base-url", "https://github.com/emanuel-frs/KAMI/releases/download/v1.15.0/",
        "--appimage", "kami-1.15.0-linux-x86_64.AppImage", str(tmp_path / "a.sig"),
        "--windows", "kami-1.15.0-windows-x64-setup.exe", str(tmp_path / "w.sig"),
        "--changelog", str(tmp_path / "CHANGELOG.md"),
        "--data", "2026-11-01T12:00:00Z",
    ])
    doc = json.loads(capsys.readouterr().out)
    assert doc == {
        "version": "1.15.0",
        "notes": "### Adicionado\n- idioma: 10 línguas.",
        "pub_date": "2026-11-01T12:00:00Z",
        "platforms": {
            "linux-x86_64": {
                "signature": "assinatura-appimage",
                "url": "https://github.com/emanuel-frs/KAMI/releases/download/v1.15.0/kami-1.15.0-linux-x86_64.AppImage",
            },
            "windows-x86_64": {
                "signature": "assinatura-windows",
                "url": "https://github.com/emanuel-frs/KAMI/releases/download/v1.15.0/kami-1.15.0-windows-x64-setup.exe",
            },
        },
    }


def test_rpm_ganha_a_chave_do_pacote(tmp_path):
    g = _script()
    for nome in ("a", "w", "r"):
        (tmp_path / f"{nome}.sig").write_text(f"assinatura-{nome}", encoding="utf-8")
    doc = g.gerar("1.15.0", "https://x/", ("k.AppImage", tmp_path / "a.sig"), ("k.exe", tmp_path / "w.sig"), rpm=("k.rpm", tmp_path / "r.sig"))
    # o updater de uma instalação .rpm procura linux-x86_64-rpm antes de linux-x86_64
    assert doc["platforms"]["linux-x86_64-rpm"] == {"signature": "assinatura-r", "url": "https://x/k.rpm"}
    assert doc["platforms"]["linux-x86_64"]["url"] == "https://x/k.AppImage"


def test_assinatura_vazia_para_a_release(tmp_path):
    g = _script()
    (tmp_path / "vazia.sig").write_text("  \n", encoding="utf-8")
    (tmp_path / "w.sig").write_text("ok", encoding="utf-8")
    with pytest.raises(ValueError, match="assinatura vazia"):
        g.gerar("1.15.0", "https://x", ("a", tmp_path / "vazia.sig"), ("w", tmp_path / "w.sig"))


# ─── DIST-02: notas da página de download ───────────────────────────────

NOTAS = Path(__file__).resolve().parents[2] / "scripts" / "gerar_notas_release.py"


def _notas():
    spec = importlib.util.spec_from_file_location("gerar_notas_release", NOTAS)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def test_notas_trazem_novidades_smartscreen_e_o_hash_do_exe():
    sums = (
        "aaa111  kami-1.15.0-linux-amd64.deb\n"
        "abcdef0123  kami-1.15.0-windows-x64-setup.exe\n"
        "bbb222  latest.json\n"
    )
    texto = _notas().gerar("1.15.0", CHANGELOG, sums)
    assert "- idioma: 10 línguas." in texto  # a seção do CHANGELOG
    assert "aviso de versão nova" not in texto  # e só ela
    assert "editor desconhecido" in texto and "Executar assim mesmo" in texto
    assert "Get-FileHash .\\kami-1.15.0-windows-x64-setup.exe -Algorithm SHA256" in texto
    assert "`ABCDEF0123`" in texto  # o Get-FileHash mostra em maiúsculas
    assert "kami-1.15.0-linux-x86_64.AppImage" in texto


def test_notas_param_sem_o_exe_no_sha256sums():
    with pytest.raises(ValueError, match="não está no SHA256SUMS"):
        _notas().gerar("1.15.0", CHANGELOG, "aaa111  kami-1.15.0-linux-amd64.deb\n")


# ─── LOJA-05: a linha da Microsoft Store ────────────────────────────────

SUMS_115 = "abcdef0123  kami-1.15.0-windows-x64-setup.exe\n"


def test_notas_sem_store_id_nao_falam_da_store():
    texto = _notas().gerar("1.15.0", CHANGELOG, SUMS_115)
    assert "Microsoft Store" not in texto
    assert "| Windows 10/11 | `kami-1.15.0-windows-x64-setup.exe`" in texto


def test_notas_com_store_id_poem_o_kami_desktop_antes_do_exe():
    texto = _notas().gerar("1.15.0", CHANGELOG, SUMS_115, "9NABCDEFGHIJ")
    loja = texto.index("https://apps.microsoft.com/detail/9NABCDEFGHIJ")
    assert loja < texto.index("kami-1.15.0-windows-x64-setup.exe")
    assert "Desinstalar apaga os dados" in texto


def test_store_id_vazio_ausente_e_invalido(tmp_path):
    notas = _notas()
    assert notas.store_id(tmp_path / "nao-existe.json") == ""
    vazio = tmp_path / "vazio.json"
    vazio.write_text('{"store_id": ""}', encoding="utf-8")
    assert notas.store_id(vazio) == ""
    bom = tmp_path / "bom.json"
    bom.write_text('{"store_id": "9NABCDEFGHIJ"}', encoding="utf-8")
    assert notas.store_id(bom) == "9NABCDEFGHIJ"
    ruim = tmp_path / "ruim.json"
    ruim.write_text('{"store_id": "https://apps.microsoft.com/x"}', encoding="utf-8")
    with pytest.raises(ValueError, match="store_id inválido"):
        notas.store_id(ruim)


def test_loja_json_do_repositorio_e_valido():
    # o arquivo que a página de download e o release.yml leem
    _notas().store_id()
