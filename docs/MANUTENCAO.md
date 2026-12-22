# Manutenção: voltando depois de muito tempo

Guia para quem retoma o Kami depois de meses (ou anos) parado, seja para
soltar uma correção, seja para continuar o desenvolvimento. Ele descreve
o que costuma ter envelhecido e em que ordem conferir. O passo a passo de
cada release continua no README e nos workflows.

## Versões fixadas

| Ferramenta | Onde está fixada | Observação |
|---|---|---|
| Python | `.python-version` e `python-version:` nos workflows | vai **dentro** do backend empacotado (PyInstaller); suporte do 3.14 até out/2030 |
| Node.js | `.nvmrc` e `node-version:` nos workflows | só para os testes do frontend; suporte do 24 até abr/2028 |
| Rust | `rust-toolchain.toml` e `toolchain:` nos workflows | o `rustup` instala a versão sozinho ao rodar `cargo` |
| Actions do GitHub | SHA de cada `uses:` nos workflows | o Dependabot atualiza o SHA e o comentário da versão |

Para subir uma delas, troque **todos** os lugares da linha da tabela no
mesmo commit e rode o CI inteiro (PR para `main`, que inclui o e2e).

## Primeiro dia de volta

1. `git pull` em `main` e `develop`; confira se há PRs do Dependabot
   abertos e se a auditoria (`.github/workflows/auditoria.yml`) está
   falhando. Ela roda no dia 1 de cada mês (e em todo PR); vulnerabilidade alta ou crítica a faz
   falhar, e uma exceção vencida em `.github/auditoria-excecoes.toml`
   também.
2. Recrie os ambientes locais: `python3.14 -m venv .venv` +
   `pip install -r backend/requirements.txt pytest-cov pyinstaller`, e
   `npm ci`.
3. Rode `pytest` (em `backend/`) e `npm test`. Se algo quebrou só por
   tempo (data fixa, versão de dependência), corrija antes de mexer em
   qualquer outra coisa.
4. Rode o CI manualmente (aba Actions → Smoke test → "Run workflow") para
   saber se os runners do GitHub ainda servem (próxima seção).

## Runners do GitHub que vão ser aposentados

O GitHub aposenta imagens antigas de tempos em tempos e avisa antes. Os
jobs que usam imagem fixa passam a falhar com "the runner image is
deprecated/removed".

- **`ubuntu-22.04`** (build Linux, release, smoke test): é a imagem mais
  antiga disponível de propósito. O binário Linux compilado nela roda nas
  distros com glibc igual ou mais nova, então trocar para `ubuntu-24.04`
  deixa de fora quem tem distro mais antiga. Ao trocar, confira o
  AppImage e o `.deb` numa distro da época da imagem antiga e atualize a
  seção de sistemas suportados do README.
- **`windows-2022`** (só o job `e2e-windows`): está preso nela porque o
  WebView2 133 em diante quebra a automação pelo `msedgedriver` (ver o
  comentário no `smoke-test.yml`). Quando ela sumir, tente
  `windows-latest` primeiro, porque a Microsoft pode ter corrigido. Se
  ainda falhar com "DevToolsActivePort file doesn't exist", uma saída a
  tentar é instalar uma versão antiga do WebView2 Runtime ("Fixed
  Version") dentro do job e apontar o app para ela
  (`WEBVIEW2_BROWSER_EXECUTABLE_FOLDER`).
- O build do Windows usa `windows-latest`: normalmente basta continuar
  funcionando.

## Quando a auditoria falhar

1. Abra a execução (Actions → Auditoria de dependências): o resumo lista
   o ecossistema, o pacote, o identificador (GHSA, PYSEC, RUSTSEC) e a
   gravidade; os relatórios completos ficam no artefato
   `auditoria-relatorios`.
2. **Tem versão corrigida:** atualize só esse pacote numa branch
   (`pip`: suba o mínimo em `backend/requirements.txt`; `cargo update -p
   <pacote>`; `npm update <pacote>`), rode o CI completo e publique uma
   correção (seção abaixo).
3. **Não tem correção, ou não afeta o Kami** (a função vulnerável não é
   usada): registre em `.github/auditoria-excecoes.toml` com o motivo e
   um `revisar_ate` de no máximo três meses, e escreva a exceção no
   `SECURITY.md`. Vencida a data, a auditoria volta a falhar. Uma falha
   **crítica** sem correção segura a próxima versão.
4. Avisos de "sem manutenção" ou "unsound" não fazem a auditoria falhar;
   revise-os na próxima atualização de dependências.

## Atualizar dependências em bloco

O Dependabot abre um PR por ecossistema (pip, cargo, npm, actions),
agrupado, para `develop`. Depois de muito tempo parado:

1. Junte tudo numa branch: `git switch -c chore/deps-<data> develop`, faça
   merge dos PRs do Dependabot (ou rode `pip install -U`, `cargo update`,
   `npm update` e suba os mínimos do `backend/requirements.txt`).
2. Versão maior (ex.: FastAPI 1.0, Tauri 3): leia o guia de migração
   antes. Nesse caso, uma por PR.
3. CI completo + o app real aberto: as 9 telas, configurações, backup
   com senha, PIN.
4. Se um PR do Dependabot foi fechado sem merge, ele passa a ignorar
   aquela versão; para voltar, comente `@dependabot unignore <nome>` num
   PR dele.

## Soltar uma correção partindo da última versão

Exemplo: a última publicada é a 2.0.0 e apareceu um bug.

1. `git switch -c hotfix/2.0.1 main`
2. Corrija, com teste; rode `pytest` e `npm test`.
3. `./scripts/bump-version.sh 2.0.1 --no-tag`, reescreva a entrada do
   `CHANGELOG.md` à mão e faça o commit `chore(release): v2.0.1`.
   `./scripts/conferir-release.sh` tem que terminar em "pronto pra
   release" (o CI do PR e o `release.yml` rodam o mesmo script).
4. PR para `main` (o CI roda o e2e), merge com merge commit, tag **no
   commit de release** (`git tag -a v2.0.1 <commit> -m v2.0.1 && git push
   origin v2.0.1`). O `release.yml` gera e publica os instaladores; não
   use `gh release create`.
5. Traga a correção para `develop`:
   `git switch develop && git merge --ff-only origin/main` (ou merge
   normal, se `develop` andou).

## A chave de assinatura das atualizações

O aviso de versão nova (DIST-01) consulta o `latest.json` da última
Release e, se a pessoa pede "atualizar agora", confere o pacote baixado
com a **chave pública** que está em `src-tauri/tauri.conf.json` ›
`plugins.updater.pubkey`. A **chave privada** (com senha) assina o
AppImage e o instalador do Windows na release:

- no GitHub: secrets `TAURI_SIGNING_PRIVATE_KEY` (o conteúdo do arquivo
  `.key`) e `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. O `release.yml` para
  logo no começo se faltar um deles;
- fora do GitHub: o arquivo `kami-updater.key` e a senha, guardados pelo
  Emanuel (gerenciador de senhas / pendrive). Gerados em 2026-10-22 com
  `cargo tauri signer generate`.

Os builds do smoke test não assinam (`--config ci/sem-updater.json`): a
chave só existe na release.

**Trocar a chave sem perder ninguém:** publique uma versão assinada com a
chave ANTIGA que já traga a pública NOVA no `tauri.conf.json`; quem
atualizar por ela passa a aceitar a nova. Só depois troque os secrets.

**Se a privada se perder:** quem já tem o app não aceita mais
atualização pelo app (assinatura não confere) e precisa baixar o
instalador novo na página de Releases uma vez. Gere uma chave nova,
troque a pública no `tauri.conf.json` e os secrets, e avise nas notas da
release.

**Testar a atualização** sem publicar nada: compile com
`--config ci/teste-atualizacao.json` (única configuração que aceita http)
e aponte o app pra um servidor local com `KAMI_ATUALIZACAO_URL=http://127.0.0.1:<porta>/latest.json`
— o `scripts/gerar_latest_json.py` monta o arquivo a partir dos `.sig`.
O CI faz isso sozinho nos PRs pra `main`: Windows
(`tests/e2e/atualizacao-e2e.mjs`) e `.rpm` num Fedora com o rpm exigindo
assinatura GPG (`tests/e2e/atualizacao-rpm-e2e.mjs`, job
`rpm-update-fedora`), pela tela, da versão atual pra seguinte — com a
janela de senha cancelada e depois de verdade, até o app reabrir. Esse
segundo existe porque a 1.18 → 2.0.0 falhou no Fedora sem nenhum teste
ver: o plugin do Tauri rodava `rpm -U` puro, e o rpm 6 recusa pacote sem
GPG. O `.rpm` agora é instalado pelo próprio Kami
(`src-tauri/src/atualizacao.rs` › `instalar_rpm`).
Além disso, todo dia 1 o Smoke test roda sozinho na `main` (P-197): se
uma distro ou o Windows mudar e quebrar instalação ou atualização, o
GitHub manda e-mail. Depois de 60 dias sem atividade no repositório o
GitHub desliga o agendamento (avisa antes); reative em Actions › Smoke
test › Enable workflow.

## A chave GPG do repositório Linux (REPO-01)

Desde a 2.3.0 o `.rpm` sai assinado com GPG (e, com o REPO-02, também o
índice do repositório do dnf e do apt). É uma chave diferente da do
updater: o updater confere o arquivo baixado pelo app; a GPG é a que o
`rpm`, o `dnf` e o `apt` de quem instala conferem.

- **Pública:** `docs/linux/kami.asc` (vai pro site; quem adiciona o
  repositório importa ela). Fingerprint
  `AFC8 A8C2 99EC 0378 1514 DF1C BAD3 8D2C 86B7 1B9B`, RSA 4096, só
  assina, **sem validade** (P-212). O mesmo fingerprint está fixo em
  `scripts/assinar_rpm.sh`: se o segredo tiver outra chave, a release para.
- **No GitHub:** secrets `KAMI_REPO_GPG_PRIVATE_KEY` (a privada em ASCII)
  e `KAMI_REPO_GPG_PASSPHRASE`. O `release.yml` para logo no começo se
  faltar um deles; o Smoke test assina uma cópia do `.rpm` em todo PR e
  confere com a pública, então senha ou chave errada aparecem antes da tag.
- **Fora do GitHub:** a pasta `~/.kami-repo-gpg` no computador do Emanuel
  (com o certificado de revogação em `openpgp-revocs.d/`) e uma cópia
  cifrada (`kami-repo-backup.tar.gz.gpg`, AES-256 com senha própria) no
  Google Drive. As duas senhas ficam só no gerenciador de senhas. Gerada
  em 2026-12-22 (M6).

`scripts/assinar_rpm.sh` assina e confere num banco rpm descartável;
`scripts/conferir_rpm_assinado.sh` confere um `.rpm` contra
`docs/linux/kami.asc`. Assinar muda os bytes do `.rpm`, então a
assinatura do updater (`.rpm.sig`) é feita depois, no mesmo passo do
`release.yml`.

**Se a privada vazar:** importe o certificado de revogação
(`gpg --import openpgp-revocs.d/<fingerprint>.rev`), publique a pública
revogada no lugar de `docs/linux/kami.asc`, gere uma chave nova, troque
os secrets e o fingerprint do script, e avise nas notas da release: quem
usa o repositório precisa importar a chave nova uma vez.

**Se a privada se perder** (sem vazar): mesma troca, sem revogar.

## Kami Desktop na Microsoft Store (M4)

A Store tem o Kami com o nome **Kami Desktop** (conta individual,
editor `emanuel-frs`). A conta individual não tem envio automático (a CLI
da Store exige Entra ID), então cada versão vai à mão:

1. Publique a release normalmente (seção acima). Numa tag estável (sem
   hífen), o job do Windows do `release.yml` também gera o
   `kami-desktop-<versão>.msix` e o guarda como **artefato do workflow**
   `msix-store` (90 dias), junto com o relatório do WACK (`wack/`). O
   `.msix` não vai para a página da Release (P-200): só para a Store.
2. Confira o resumo do job: o **resultado geral do WACK** tem que ser
   PASS. O teste opcional "Blocked executables" dá ✗ desde a primeira
   execução (2026-12-15) e é esperado: ele aponta referências a APIs que
   abrem processos (o Kami abre o backend, links e o instalador do
   Ollama) e nomes como "cmd" dentro das bibliotecas. Só importa para o
   Windows no modo S e não muda o resultado geral. Qualquer ✗ num teste
   obrigatório reprova a certificação.
3. Partner Center › Kami Desktop › **Update** na última submissão:
   troque o pacote em **Packages**, escreva **What's new in this version**
   (pt-BR e en-US, até 1.500 caracteres, a partir do CHANGELOG) e envie.
   O resto (listagem, notas da certificação, `runFullTrust`) continua o
   mesmo — o roteiro completo está em `docs/loja/PARTNER-CENTER.md`.
4. Se a mudança mexe em algo da listagem (um recurso novo, IA, coleta de
   dados), atualize também `docs/loja/LISTAGEM.md`, a
   `docs/privacidade.html` (data no topo) e, se for o caso, o
   questionário de classificação etária.

O Store ID (`9…`, 12 letras e números, em Product identity) fica em `docs/loja/loja.json`.
Com ele preenchido, a página de download e a página de cada Release
mostram o botão da Store ao lado do `.exe`. Vazio, nada aparece.

Para testar o pacote sem publicar nada, o job "Windows MSIX package" do
Smoke test (rodar manualmente) gera, instala, roda o e2e e o WACK no
pacote, e o job "Windows MSIX copies the .exe data" testa a cópia dos
dados do Kami do `.exe`.
