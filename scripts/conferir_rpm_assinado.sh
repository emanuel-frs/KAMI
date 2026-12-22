#!/usr/bin/env bash
# REPO-01: confere que cada .rpm está assinado pela chave pública do
# repositório Linux do Kami (docs/linux/kami.asc), como o dnf de quem
# instala vai conferir. Banco rpm descartável: não mexe no sistema.
#
# Uso: scripts/conferir_rpm_assinado.sh arquivo.rpm [mais.rpm ...]
# KAMI_REPO_GPG_PUBLICA troca a chave pública (teste local).
set -euo pipefail

raiz="$(CDPATH='' cd "$(dirname "$0")/.." && pwd)"
publica="${KAMI_REPO_GPG_PUBLICA:-$raiz/docs/linux/kami.asc}"

fail() {
  printf 'conferir_rpm_assinado: ERRO: %s\n' "$*" >&2
  exit 1
}

[ "$#" -gt 0 ] || fail "informe ao menos um .rpm"
[ -s "$publica" ] || fail "chave pública não encontrada: $publica"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
# o "key ID" que o rpm mostra são os 8 últimos dígitos do fingerprint
id="$(gpg --batch --with-colons --show-keys "$publica" 2>/dev/null \
  | awk -F: '/^fpr/ { print tolower(substr($10, length($10) - 7)); exit }')"
[ -n "$id" ] || fail "não consegui ler a chave pública $publica"

rpm --dbpath "$tmp" --initdb
rpm --dbpath "$tmp" --import "$publica"
for arquivo in "$@"; do
  saida="$(rpm --dbpath "$tmp" --checksig -v "$arquivo" 2>&1)" \
    || fail "assinatura não confere em $arquivo:
$saida"
  grep -qi "key ID $id: OK" <<<"$saida" \
    || fail "$arquivo não está assinado pela chave do repositório ($id):
$saida"
  printf 'conferir_rpm_assinado: %s ok (chave %s)\n' "$(basename "$arquivo")" "$id"
done
