#!/usr/bin/env bash
# REPO-01: assina .rpm com a chave GPG do repositório Linux do Kami.
#
# Uso: KAMI_REPO_GPG_PRIVATE_KEY=... KAMI_REPO_GPG_PASSPHRASE=... \
#        scripts/assinar_rpm.sh arquivo.rpm [mais.rpm ...]
#
# A chave vem dos segredos do GitHub (M6). O script confere que a chave é a
# do Kami (fingerprint fixo abaixo, o mesmo de docs/linux/kami.asc), assina
# com rpmsign e confere a assinatura num banco rpm descartável, com só a
# chave pública importada. Nada fica no disco: o GNUPGHOME é temporário.
#
# Atenção: assinar muda os bytes do .rpm. A assinatura do updater (.rpm.sig,
# minisign) tem que ser feita DEPOIS deste script.
#
# KAMI_REPO_GPG_FPR troca o fingerprint esperado (só para teste local com
# chave descartável).
set -euo pipefail

FPR_KAMI="AFC8A8C299EC03781514DF1CBAD38D2C86B71B9B"
FPR_ESPERADO="${KAMI_REPO_GPG_FPR:-$FPR_KAMI}"

fail() {
  printf 'assinar_rpm: ERRO: %s\n' "$*" >&2
  exit 1
}

[ "$#" -gt 0 ] || fail "informe ao menos um .rpm"
[ -n "${KAMI_REPO_GPG_PRIVATE_KEY:-}" ] || fail "falta KAMI_REPO_GPG_PRIVATE_KEY"
[ -n "${KAMI_REPO_GPG_PASSPHRASE:-}" ] || fail "falta KAMI_REPO_GPG_PASSPHRASE"
command -v rpmsign >/dev/null || fail "rpmsign não encontrado (pacote rpm)"
command -v gpg >/dev/null || fail "gpg não encontrado"
for arquivo in "$@"; do
  [ -f "$arquivo" ] || fail "não existe: $arquivo"
  # o rpmsign grava a assinatura em <arquivo>.sig e falha com "File exists"
  # se já houver um (o .rpm.sig do updater, que assinar invalida mesmo)
  [ ! -e "$arquivo.sig" ] || fail "apague $arquivo.sig antes: o rpmsign usa esse nome (e assinar invalida a assinatura do updater, que se refaz depois)"
done

tmp="$(mktemp -d)"
trap 'gpgconf --homedir "$tmp/gnupg" --kill all >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
export GNUPGHOME="$tmp/gnupg"
mkdir -m 700 "$GNUPGHOME"
senha="$tmp/senha"
( umask 077; printf '%s' "$KAMI_REPO_GPG_PASSPHRASE" > "$senha" )

printf '%s\n' "$KAMI_REPO_GPG_PRIVATE_KEY" \
  | gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$senha" --import \
  || fail "a chave privada não importou"

fpr="$(gpg --batch --with-colons --list-secret-keys | awk -F: '/^fpr/ { print $10; exit }')"
[ "$fpr" = "$FPR_ESPERADO" ] \
  || fail "a chave do segredo ($fpr) não é a do repositório do Kami ($FPR_ESPERADO)"

# senha errada só aparece ao assinar; testa antes, com mensagem clara
printf 'teste' | gpg --batch --quiet --pinentry-mode loopback --passphrase-file "$senha" \
  --local-user "$fpr" --detach-sign --output /dev/null \
  || fail "a senha (KAMI_REPO_GPG_PASSPHRASE) não abre a chave"

# o rpm do Ubuntu procura /usr/bin/gpg2; passa o gpg que existe
rpmsign \
  --define "__gpg $(command -v gpg)" \
  --define "_gpg_name $fpr" \
  --define "_gpg_path $GNUPGHOME" \
  --define "_gpg_sign_cmd_extra_args --batch --pinentry-mode loopback --passphrase-file $senha" \
  --addsign "$@" >/dev/null 2>"$tmp/rpmsign.log" \
  || fail "rpmsign falhou: $(cat "$tmp/rpmsign.log")"

# confere como quem instala: banco rpm vazio, só com a chave pública
gpg --batch --armor --export "$fpr" > "$tmp/publica.asc"
mkdir "$tmp/rpmdb"
rpm --dbpath "$tmp/rpmdb" --initdb
rpm --dbpath "$tmp/rpmdb" --import "$tmp/publica.asc"
for arquivo in "$@"; do
  saida="$(rpm --dbpath "$tmp/rpmdb" --checksig -v "$arquivo" 2>&1)" \
    || fail "assinatura não confere em $arquivo: $saida"
  grep -qi "signature.*ok" <<<"$saida" || fail "$arquivo saiu sem assinatura: $saida"
  grep -qi "${fpr: -8}" <<<"$saida" || fail "$arquivo não foi assinado pela chave do Kami: $saida"
  printf 'assinar_rpm: %s assinado (%s)\n' "$(basename "$arquivo")" "${fpr: -16}"
done
