#!/usr/bin/env python3
"""REPO-05: catálogo AppStream do repositório do Kami, a partir do metainfo
(packaging/linux/io.github.emanuel_frs.KAMI.metainfo.xml).

É o catálogo que faz o GNOME Software / KDE Discover acharem o Kami na busca
depois que o repositório foi adicionado: o PackageKit (Fedora) lê o tipo
`appstream` do repomd.xml; o apt com o pacote `appstream` (Debian/Ubuntu)
lê o `dep11/Components-amd64.yml.gz`.

Uso:
  gerar_catalogo_appstream.py --metainfo M --url URL --versoes 2.3.0=1797964592,2.2.0 \
      --xml catalogo.xml.gz --dep11 Components-amd64.yml.gz

--url é o endereço do site; o ícone fica em <url>/linux/kami-128.png.
Cada versão pode levar =<timestamp unix> do build, que vira a data dela.
"""
import argparse
import gzip
import json
import xml.etree.ElementTree as ET

XML_LANG = "{http://www.w3.org/XML/1998/namespace}lang"


def _texto(el):
    return (el.text or "").strip()


def _lang_dep11(el):
    """O DEP-11 usa o idioma com sublinhado (pt_BR): com pt-BR, o appstream
    do Debian/Ubuntu não acha a tradução e mostra sempre o inglês."""
    return el.get(XML_LANG, "C").replace("-", "_")


def _por_idioma(raiz, tag):
    """{"C": texto, "pt_BR": texto} das tags com e sem xml:lang."""
    return {_lang_dep11(el): _texto(el) for el in raiz.findall(tag)}


def _descricao_por_idioma(raiz):
    """A descrição em HTML simples (<p>, <ul><li>) separada por idioma."""
    desc = raiz.find("description")
    por = {}
    for el in desc:
        if el.tag == "p":
            por.setdefault(_lang_dep11(el), []).append(f"<p>{_texto(el)}</p>")
        elif el.tag == "ul":
            itens = {}
            for li in el.findall("li"):
                itens.setdefault(_lang_dep11(li), []).append(f"<li>{_texto(li)}</li>")
            for lang, lis in itens.items():
                por.setdefault(lang, []).append("<ul>" + "".join(lis) + "</ul>")
    return {lang: "".join(partes) for lang, partes in por.items()}


def _descricoes_xml(desc):
    """No catálogo a tradução vai na <description> inteira, uma por idioma:
    o xml:lang em cada <p>/<li> (válido no metainfo) se perde no cache do
    sistema e o GNOME Software mostra os dois idiomas misturados."""
    por = {}
    for el in desc:
        if el.tag == "p":
            p = ET.Element("p")
            p.text = _texto(el)
            por.setdefault(el.get(XML_LANG, "C"), []).append(p)
        elif el.tag == "ul":
            listas = {}
            for li in el.findall("li"):
                novo = ET.Element("li")
                novo.text = _texto(li)
                listas.setdefault(li.get(XML_LANG, "C"), ET.Element("ul")).append(novo)
            for lang, ul in listas.items():
                por.setdefault(lang, []).append(ul)
    saida = []
    for lang, filhos in por.items():
        d = ET.Element("description", {} if lang == "C" else {XML_LANG: lang})
        d.extend(filhos)
        saida.append(d)
    return saida


def catalogo_xml(raiz, icone, versoes):
    comp = ET.fromstring(ET.tostring(raiz))
    desc = comp.find("description")
    pos = list(comp).index(desc)
    comp.remove(desc)
    for i, d in enumerate(_descricoes_xml(desc)):
        comp.insert(pos + i, d)
    # catálogo: o pacote que instala, o ícone remoto e as versões do repositório
    pkg = ET.Element("pkgname")
    pkg.text = "kami"
    comp.insert(1, pkg)
    icon = ET.SubElement(comp, "icon", {"type": "remote", "width": "128", "height": "128"})
    icon.text = icone
    releases = ET.SubElement(comp, "releases")
    for v, quando in versoes:
        ET.SubElement(releases, "release", {"version": v, **({"timestamp": quando} if quando else {})})
    colecao = ET.Element("components", {"version": "1.0", "origin": "kami"})
    colecao.append(comp)
    ET.indent(colecao)
    return b'<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(colecao, encoding="utf-8")


def catalogo_dep11(raiz, icone, versoes, url):
    """DEP-11 em YAML; os valores vão em JSON, que também é YAML válido."""
    j = json.dumps
    linhas = [
        "---",
        "File: DEP-11",
        "Version: '1.0'",
        "Origin: kami-stable-main",
        f"MediaBaseUrl: {j(url + '/linux')}",
        "---",
        f"Type: {raiz.get('type')}",
        f"ID: {j(_texto(raiz.find('id')))}",
        "Package: kami",
        f"Name: {j(_por_idioma(raiz, 'name'), ensure_ascii=False)}",
        f"Summary: {j(_por_idioma(raiz, 'summary'), ensure_ascii=False)}",
        f"Description: {j(_descricao_por_idioma(raiz), ensure_ascii=False)}",
        f"ProjectLicense: {j(_texto(raiz.find('project_license')))}",
        f"Categories: {j([_texto(c) for c in raiz.find('categories')])}",
        f"Launchable: {j({'desktop-id': [_texto(raiz.find('launchable'))]})}",
        f"Url: {j({u.get('type'): _texto(u) for u in raiz.findall('url')})}",
        f"Icon: {j({'remote': [{'url': icone, 'width': 128, 'height': 128}]})}",
    ]
    capturas = []
    for s in raiz.find("screenshots"):
        cap = {"caption": {"C": _texto(s.find("caption"))}, "source-image": {"url": _texto(s.find("image"))}}
        if s.get("type") == "default":
            cap = {"default": True, **cap}
        capturas.append(cap)
    linhas.append(f"Screenshots: {j(capturas, ensure_ascii=False)}")
    releases = [{"version": v, "type": "stable", **({"unix-timestamp": int(q)} if q else {})} for v, q in versoes]
    linhas.append(f"Releases: {j(releases)}")
    linhas.append(f"ContentRating: {j({raiz.find('content_rating').get('type'): {}})}")
    return ("\n".join(linhas) + "\n").encode("utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--metainfo", required=True)
    ap.add_argument("--url", required=True)
    ap.add_argument("--versoes", required=True, help="separadas por vírgula, da mais nova pra mais antiga")
    ap.add_argument("--xml", required=True)
    ap.add_argument("--dep11", required=True)
    a = ap.parse_args()
    raiz = ET.parse(a.metainfo).getroot()
    url = a.url.rstrip("/")
    icone = f"{url}/linux/kami-128.png"
    versoes = [tuple((v.split("=", 1) + [""])[:2]) for v in a.versoes.split(",") if v]
    with gzip.open(a.xml, "wb") as f:
        f.write(catalogo_xml(raiz, icone, versoes))
    with gzip.open(a.dep11, "wb") as f:
        f.write(catalogo_dep11(raiz, icone, versoes, url))


if __name__ == "__main__":
    main()
