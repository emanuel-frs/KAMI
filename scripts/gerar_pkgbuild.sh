#!/bin/sh
# Gera o PKGBUILD publicado (Release e AUR) a partir do modelo em
# packaging/arch/PKGBUILD (LIN-02): versão fixa no lugar da leitura do
# VERSION e o SHA-256 real do .deb no lugar do SKIP — o makepkg confere o
# pacote sozinho, sem depender de baixar o SHA256SUMS.
#
# Uso: scripts/gerar_pkgbuild.sh <versão> <SHA256SUMS> [modelo] > PKGBUILD
#
# Falha (sem imprimir nada) se o .deb da versão não estiver no SHA256SUMS
# ou se o modelo não tiver as linhas esperadas. Usado pelo release.yml,
# pelo smoke-test.yml e pelo install.sh (clone com a mesma versão).
set -eu

versao=${1:-}
sums=${2:-}
modelo=${3:-$(dirname "$0")/../packaging/arch/PKGBUILD}

falha() {
  printf 'gerar_pkgbuild: %s\n' "$*" >&2
  exit 1
}

[ -n "$versao" ] && [ -n "$sums" ] || falha "uso: $0 <versão> <SHA256SUMS> [modelo]"
case "$versao" in
  *[!0-9A-Za-z.-]*) falha "versão inválida: $versao" ;;
esac
[ -r "$sums" ] || falha "SHA256SUMS não encontrado: $sums"
[ -r "$modelo" ] || falha "modelo não encontrado: $modelo"

deb="kami-${versao}-linux-amd64.deb"
hash=$(awk -v nome="$deb" '$2 == nome { print $1; exit }' "$sums")
printf '%s' "$hash" | grep -Eq '^[0-9a-f]{64}$' || falha "$deb não está no SHA256SUMS"

[ "$(grep -c '^pkgver=' "$modelo")" -eq 1 ] || falha "o modelo precisa de exatamente uma linha pkgver="
[ "$(grep -c "^sha256sums=('SKIP')$" "$modelo")" -eq 1 ] ||
  falha "o modelo precisa de exatamente uma linha sha256sums=('SKIP')"

sed -e "s/^pkgver=.*/pkgver=${versao}/" \
  -e "s/^sha256sums=('SKIP')$/sha256sums=('${hash}')/" "$modelo"
