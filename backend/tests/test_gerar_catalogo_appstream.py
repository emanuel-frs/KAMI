"""REPO-05: o catálogo AppStream do repositório (scripts/gerar_catalogo_appstream.py)."""
import gzip
import importlib.util
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SCRIPT = RAIZ / "scripts" / "gerar_catalogo_appstream.py"
METAINFO = RAIZ / "packaging" / "linux" / "io.github.emanuel_frs.KAMI.metainfo.xml"
URL = "https://emanuel-frs.github.io/KAMI"


def _modulo():
    spec = importlib.util.spec_from_file_location("gerar_catalogo_appstream", SCRIPT)
    modulo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(modulo)
    return modulo


def _gerar(tmp_path, versoes="2.4.0=1798000000,2.3.0"):
    m = _modulo()
    xml, dep11 = tmp_path / "kami.xml.gz", tmp_path / "Components-amd64.yml.gz"
    argv = sys.argv
    sys.argv = ["x", "--metainfo", str(METAINFO), "--url", URL + "/", "--versoes", versoes,
                "--xml", str(xml), "--dep11", str(dep11)]
    try:
        m.main()
    finally:
        sys.argv = argv
    return gzip.decompress(xml.read_bytes()).decode(), gzip.decompress(dep11.read_bytes()).decode()


def test_metainfo_bate_com_o_pacote():
    raiz = ET.parse(METAINFO).getroot()
    assert raiz.findtext("id") == "io.github.emanuel_frs.KAMI"
    # o lançador que o Tauri instala é /usr/share/applications/Kami.desktop
    assert raiz.findtext("launchable") == "Kami.desktop"
    conf = json.loads((RAIZ / "src-tauri" / "tauri.conf.json").read_text(encoding="utf-8"))
    destino = "/usr/share/metainfo/io.github.emanuel_frs.KAMI.metainfo.xml"
    for formato in ("deb", "rpm"):
        assert destino in conf["bundle"]["linux"][formato]["files"]


def test_catalogo_xml_tem_pacote_icone_e_versoes(tmp_path):
    xml, _ = _gerar(tmp_path)
    comp = ET.fromstring(xml).find("component")
    assert comp.findtext("pkgname") == "kami"
    icone = comp.find("icon")
    assert icone.get("type") == "remote" and icone.text == URL + "/linux/kami-128.png"
    assert [(r.get("version"), r.get("timestamp")) for r in comp.find("releases")] == [
        ("2.4.0", "1798000000"), ("2.3.0", None)]
    resumos = {s.get("{http://www.w3.org/XML/1998/namespace}lang", "C") for s in comp.findall("summary")}
    assert {"C", "pt-BR"} <= resumos


def test_catalogo_xml_tem_uma_descricao_por_idioma(tmp_path):
    # o GNOME Software mostrava inglês e português misturados quando o
    # xml:lang ficava em cada <p>/<li>, como no metainfo
    xml, _ = _gerar(tmp_path)
    lang = "{http://www.w3.org/XML/1998/namespace}lang"
    descricoes = {d.get(lang, "C"): d for d in ET.fromstring(xml).find("component").findall("description")}
    assert set(descricoes) == {"C", "pt-BR"}
    for d in descricoes.values():
        assert not [el for el in list(d.iter())[1:] if el.get(lang)]
    assert descricoes["C"].findtext("p").startswith("Kami brings")
    assert descricoes["pt-BR"].findtext("p").startswith("O Kami junta")
    assert len(descricoes["pt-BR"].find("ul")) == len(descricoes["C"].find("ul"))


def test_dep11_e_yaml_com_os_mesmos_dados(tmp_path):
    _, dep11 = _gerar(tmp_path, versoes="2.3.0=1797964592")
    docs = dep11.split("---\n")
    assert "File: DEP-11" in docs[1]
    campos = {}
    for linha in docs[2].splitlines():
        chave, valor = linha.split(": ", 1)
        campos[chave] = valor
    assert json.loads(campos["ID"]) == "io.github.emanuel_frs.KAMI"
    assert campos["Package"] == "kami"
    assert json.loads(campos["Summary"])["pt_BR"].startswith("Organize carreira")
    assert json.loads(campos["Icon"])["remote"][0]["url"] == URL + "/linux/kami-128.png"
    assert json.loads(campos["Releases"]) == [{"version": "2.3.0", "type": "stable", "unix-timestamp": 1797964592}]
    descricao = json.loads(campos["Description"])
    assert descricao["C"].startswith("<p>Kami brings") and "<ul><li>" in descricao["pt_BR"]
