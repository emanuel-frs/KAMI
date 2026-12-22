#!/usr/bin/env bash
# REPO-02: monta o repositório do dnf e do apt do Kami, pronto pra ir ao
# GitHub Pages em <url>/linux/rpm e <url>/linux/deb.
#
# Uso:
#   scripts/montar_repositorio.sh --saida DIR [--url URL] [--pacotes DIR]
#
#   --saida DIR    pasta onde ficam rpm/, deb/, kami.repo e kami.sources
#   --url URL      endereço público do site (padrão: o Pages do Kami)
#   --pacotes DIR  usa os .rpm/.deb desta pasta (teste local) em vez de
#                  baixar das Releases
#
# Das Releases: as 3 últimas estáveis a partir da 2.3.0 (P-209; as
# anteriores não têm o .rpm assinado com GPG). Cada arquivo baixado é
# conferido com o SHA256SUMS da Release e cada .rpm com a chave pública
# (docs/linux/kami.asc) antes de entrar no índice. Sem nenhuma versão
# assim, não monta nada e sai com 0 (o site continua sem o repositório).
#
# Assina os índices (repomd.xml.asc, InRelease, Release.gpg) com a chave
# dos secrets KAMI_REPO_GPG_PRIVATE_KEY / _PASSPHRASE.
# REPO-05: junto vai o catálogo AppStream (do metainfo em packaging/linux),
# pra o GNOME Software / KDE Discover acharem o Kami na busca, e o ícone
# (kami-128.png).
#
# Precisa de: gpg, createrepo_c/modifyrepo_c, apt-ftparchive (apt-utils),
# rpm, python3 e, sem --pacotes, gh (com GH_TOKEN).
set -euo pipefail

raiz="$(CDPATH='' cd "$(dirname "$0")/.." && pwd)"
REPO_GH="emanuel-frs/KAMI"
URL="https://emanuel-frs.github.io/KAMI"
MINIMA="2.3.0"
MANTER=3
FPR_KAMI="AFC8A8C299EC03781514DF1CBAD38D2C86B71B9B"
FPR_ESPERADO="${KAMI_REPO_GPG_FPR:-$FPR_KAMI}"
saida=""
pacotes=""

say() { printf 'montar_repositorio: %s\n' "$*"; }
fail() { printf 'montar_repositorio: ERRO: %s\n' "$*" >&2; exit 1; }

while [ "$#" -gt 0 ]; do
  case "$1" in
    --saida) saida="${2:-}"; shift 2 ;;
    --url) URL="${2%/}"; shift 2 ;;
    --pacotes) pacotes="${2:-}"; shift 2 ;;
    *) fail "opção desconhecida: $1" ;;
  esac
done
[ -n "$saida" ] || fail "informe --saida"

tmp="$(mktemp -d)"
trap 'gpgconf --homedir "$tmp/gnupg" --kill all >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
baixados="$tmp/pacotes"
mkdir -p "$baixados"

# --- 1. os pacotes --------------------------------------------------------
if [ -n "$pacotes" ]; then
  cp "$pacotes"/*.rpm "$pacotes"/*.deb "$baixados"/
else
  command -v gh >/dev/null || fail "gh não encontrado"
  # estáveis (sem rascunho nem pré-release), da mais nova pra mais antiga
  mapfile -t tags < <(gh api "repos/$REPO_GH/releases?per_page=50" \
    --jq '.[] | select(.draft | not) | select(.prerelease | not) | .tag_name' \
    | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sed 's/^v//' | sort -rV)
  escolhidas=()
  for v in "${tags[@]}"; do
    [ "$(printf '%s\n' "$MINIMA" "$v" | sort -V | head -n1)" = "$MINIMA" ] || continue
    escolhidas+=("$v")
    [ "${#escolhidas[@]}" -lt "$MANTER" ] || break
  done
  if [ "${#escolhidas[@]}" -eq 0 ]; then
    say "nenhuma release estável a partir da $MINIMA: repositório não montado"
    exit 0
  fi
  for v in "${escolhidas[@]}"; do
    d="$tmp/v$v"
    mkdir -p "$d"
    gh release download "v$v" -R "$REPO_GH" -D "$d" \
      -p SHA256SUMS -p "kami-$v-linux-x86_64.rpm" -p "kami-$v-linux-amd64.deb"
    (cd "$d" && sha256sum --check --ignore-missing --strict SHA256SUMS >/dev/null) \
      || fail "SHA256SUMS da v$v não confere"
    [ -s "$d/kami-$v-linux-x86_64.rpm" ] && [ -s "$d/kami-$v-linux-amd64.deb" ] \
      || fail "a v$v não tem o .rpm e o .deb"
    cp "$d/kami-$v-linux-x86_64.rpm" "$d/kami-$v-linux-amd64.deb" "$baixados"/
    say "v$v incluída"
  done
fi
ls "$baixados"/*.rpm >/dev/null 2>&1 || fail "nenhum .rpm"
ls "$baixados"/*.deb >/dev/null 2>&1 || fail "nenhum .deb"
bash "$raiz/scripts/conferir_rpm_assinado.sh" "$baixados"/*.rpm

# --- 2. a chave -------------------------------------------------------------
[ -n "${KAMI_REPO_GPG_PRIVATE_KEY:-}" ] || fail "falta KAMI_REPO_GPG_PRIVATE_KEY"
[ -n "${KAMI_REPO_GPG_PASSPHRASE:-}" ] || fail "falta KAMI_REPO_GPG_PASSPHRASE"
export GNUPGHOME="$tmp/gnupg"
mkdir -m 700 "$GNUPGHOME"
senha="$tmp/senha"
( umask 077; printf '%s' "$KAMI_REPO_GPG_PASSPHRASE" > "$senha" )
printf '%s\n' "$KAMI_REPO_GPG_PRIVATE_KEY" | gpg --batch --quiet --import \
  || fail "a chave privada não importou"
fpr="$(gpg --batch --with-colons --list-secret-keys | awk -F: '/^fpr/ { print $10; exit }')"
[ "$fpr" = "$FPR_ESPERADO" ] || fail "a chave do segredo ($fpr) não é a do repositório ($FPR_ESPERADO)"
assinar() {
  gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-file "$senha" \
    --local-user "$fpr" --digest-algo SHA512 "$@"
}

rm -rf "$saida"
mkdir -p "$saida/rpm/pacotes" "$saida/deb/pool/main"

# --- REPO-05: catálogo AppStream e ícone -----------------------------------
# versão=data do build (o catálogo pede a data de cada versão)
versoes="$(for r in "$baixados"/*.rpm; do rpm -qp --qf '%{VERSION}=%{BUILDTIME}\n' "$r" 2>/dev/null; done | sort -t= -k1,1rV -u | paste -sd, -)"
python3 "$raiz/scripts/gerar_catalogo_appstream.py" \
  --metainfo "$raiz/packaging/linux/io.github.emanuel_frs.KAMI.metainfo.xml" \
  --url "$URL" --versoes "$versoes" \
  --xml "$tmp/kami.xml.gz" --dep11 "$tmp/Components-amd64.yml.gz"
cp "$raiz/src-tauri/icons/128x128.png" "$saida/kami-128.png"

# --- 3. dnf -------------------------------------------------------------------
cp "$baixados"/*.rpm "$saida/rpm/pacotes/"
createrepo_c --quiet --no-database "$saida/rpm" >/dev/null
modifyrepo_c --mdtype=appstream "$tmp/kami.xml.gz" "$saida/rpm/repodata" >/dev/null
assinar --armor --detach-sign --output "$saida/rpm/repodata/repomd.xml.asc" \
  "$saida/rpm/repodata/repomd.xml"
cat > "$saida/kami.repo" <<EOF
[kami]
name=Kami
baseurl=$URL/linux/rpm
enabled=1
gpgcheck=1
repo_gpgcheck=1
gpgkey=$URL/linux/kami.asc
metadata_expire=1d
EOF

# --- 4. apt -------------------------------------------------------------------
for deb in "$baixados"/*.deb; do
  nome="$(dpkg-deb --field "$deb" Package)_$(dpkg-deb --field "$deb" Version)_$(dpkg-deb --field "$deb" Architecture).deb"
  cp "$deb" "$saida/deb/pool/main/$nome"
done
dists="$saida/deb/dists/stable"
mkdir -p "$dists/main/binary-amd64"
(cd "$saida/deb" && apt-ftparchive packages pool/main > dists/stable/main/binary-amd64/Packages)
gzip -9n --keep "$dists/main/binary-amd64/Packages"
mkdir -p "$dists/main/dep11"
cp "$tmp/Components-amd64.yml.gz" "$dists/main/dep11/"
# o apt só baixa o DEP-11 se o Release listar também o arquivo sem
# compressão (como o Packages); ele baixa o .gz
gzip -dc "$tmp/Components-amd64.yml.gz" > "$dists/main/dep11/Components-amd64.yml"
apt-ftparchive \
  -o APT::FTPArchive::Release::Origin=Kami \
  -o APT::FTPArchive::Release::Label=Kami \
  -o APT::FTPArchive::Release::Suite=stable \
  -o APT::FTPArchive::Release::Codename=stable \
  -o APT::FTPArchive::Release::Architectures=amd64 \
  -o APT::FTPArchive::Release::Components=main \
  -o APT::FTPArchive::Release::Description="Kami — repositório oficial" \
  release "$dists" > "$tmp/Release"
mv "$tmp/Release" "$dists/Release"
assinar --clearsign --output "$dists/InRelease" "$dists/Release"
assinar --armor --detach-sign --output "$dists/Release.gpg" "$dists/Release"
cat > "$saida/kami.sources" <<EOF
Types: deb
URIs: $URL/linux/deb
Suites: stable
Components: main
Architectures: amd64
Signed-By: /etc/apt/keyrings/kami.asc
EOF

say "pronto em $saida: $(find "$saida" -name '*.rpm' | wc -l) .rpm, $(find "$saida" -name '*.deb' | wc -l) .deb"
