# Notas para a certificação — Kami Desktop

Dois textos para **Partner Center › Submission options**: as notas para o
certificador e a justificativa da capacidade restrita `runFullTrust`. A
certificação é feita em inglês, então o texto a colar está em inglês; a
tradução vem logo abaixo de cada um, só para você conferir.

A Microsoft não publica limite de caracteres para "Notes for
certification"; o texto abaixo tem ~2.900.

---

## Notes for certification (colar)

```text
WHAT KAMI IS
Kami Desktop is a local-first personal organizer (career, finances, studies, goals, habits, notes) with game mechanics (XP, levels, achievements). All data is stored on the device, in the package's LocalState folder. There is no account, no sign-in, no server of ours and no telemetry. Privacy policy: https://emanuel-frs.github.io/KAMI/privacidade.html

HOW TO TEST (no credentials needed)
1. Launch Kami Desktop. A short intro asks for a display name (any text) and an accent color, then shows an optional tour (it can be skipped).
2. A one-time notice explains that uninstalling deletes the data and suggests an extra backup folder. "Not now" closes it.
3. Every screen works without signing in: use the left menu (or Alt+1..Alt+9). Ctrl+K searches everything.
4. Quick capture: press Alt+Q, type "@ tomorrow 9am call" and press Enter. The reminder form opens already filled in; save it.
5. To log an expense, first create a place for the money. A new install has none, and saving an expense before that shows "add an account before logging entries". Go to Finances (a first-visit tip may appear; "skip all" closes it) > "wallet — banks and accounts" > "+ new account" > "+ new bank". Type any bank name (e.g. "My bank") and account name (e.g. "Checking"), tick "has balance", type a current balance (e.g. 100) and click "+ add account". Nothing is connected to a real bank. Then press Alt+Q, type "$ 12.50 lunch today" and press Enter: the expense form opens already filled in; click "+ add entry".

FINANCIAL INFORMATION (policy 10.8.3)
Kami never requires financial account information. The finance screens are a manual ledger: the user types names (e.g. "My bank") and amounts. There is no bank, card or payment connection, no card or account numbers are requested, and no purchases happen in the app. Finances are one of five optional areas; the app works fully without them.

OPTIONAL FEATURES (OFF BY DEFAULT)
- AI assistant (generative AI, disclosed in the listing): disabled until the user configures their own provider in Settings > Assistant (cloud providers with the user's own API key, or a local model through Ollama / LM Studio). No key ships with the app. The assistant only proposes changes in a preview the user must apply. Every assistant response has a "report this response" link: it opens the report form (Settings > About) prefilled with that response and the question that produced it, and the user sends it by email or GitHub issue after reviewing it.
- Email (IMAP, read-only: the mailbox is opened read-only and nothing is marked as read on the server), GitHub repository status and web search: only after the user adds their own account or key.
- "Install Ollama" (Settings > Assistant > AI on this computer): only on explicit click, to run the assistant fully offline. It downloads the official installer from Ollama's GitHub releases, verifies its SHA-256 and its Ollama Authenticode signature, and installs per user. It is not offered anywhere else.

TECHNICAL NOTES
- The app (Tauri, WebView2) starts a bundled local process, kami-backend.exe, that serves the UI on 127.0.0.1 only, on a random port, protected by a per-session token. It never listens on external interfaces, so no firewall prompt appears.
- Passwords the user saves are encrypted with a key kept in Windows Credential Manager.
- Updates come only from the Store: the built-in GitHub update check of the website version is disabled in this package.
- Optional "start with Windows" uses the package StartupTask (off by default).
- If the user had the website (.exe) version of Kami, the first launch offers a one-time copy of that data, only while the old app is closed, without changing the original files.

Contact: kami.feedback@gmail.com
```

### Tradução (só para conferir)

> **O QUE É O KAMI** — O Kami Desktop é um organizador pessoal local-first
> (carreira, finanças, estudos, metas, hábitos, notas) com mecânicas de
> jogo (XP, níveis, conquistas). Os dados ficam no aparelho, na pasta
> LocalState do pacote. Não há conta, login, servidor nosso nem
> telemetria. Política de privacidade: (link).
>
> **COMO TESTAR (sem credenciais)** — 1. Abra o Kami Desktop. Uma
> apresentação curta pede um nome (qualquer texto) e uma cor de destaque
> e mostra um tour opcional (dá para pular). 2. Um aviso único explica que
> desinstalar apaga os dados e sugere uma pasta extra de cópias; "agora
> não" fecha. 3. Todas as telas funcionam sem login: menu da esquerda (ou
> Alt+1..Alt+9). Ctrl+K busca tudo. 4. Captura rápida: Alt+Q, "@ tomorrow
> 9am call" e Enter; o formulário do lembrete abre preenchido; salve. 5.
> Para lançar um gasto, antes crie onde o dinheiro fica: uma instalação
> nova não tem nenhuma conta, e salvar um gasto antes disso mostra
> "cadastre uma conta antes de lançar". Em finanças (pode aparecer uma
> dica de primeira visita; "pular tudo" fecha) › "wallet — bancos e
> contas" › "+ nova conta" › "+ novo banco": qualquer nome de banco ("Meu
> banco") e de conta ("Corrente"), marque "possui saldo", digite um saldo
> atual (ex.: 100) e clique em "+ adicionar conta". Nada se conecta a um
> banco de verdade. Depois, Alt+Q, "$ 12.50 lunch today" e Enter: o
> formulário do gasto abre preenchido; clique em "+ lançar".
>
> **INFORMAÇÃO FINANCEIRA (10.8.3)** — O Kami nunca exige informação de
> conta financeira. As telas de finanças são um livro-caixa manual: a
> pessoa digita nomes ("Meu banco") e valores. Não há conexão com banco,
> cartão ou pagamento, nenhum número de cartão ou conta é pedido e nada é
> comprado no app. Finanças é uma de cinco áreas opcionais; o app funciona
> inteiro sem ela.
>
> **OPCIONAIS (DESLIGADOS)** — Assistente de IA generativa (declarado na
> listagem): desligado até a pessoa configurar o próprio provedor
> (nuvem com a chave dela, ou modelo local via Ollama/LM Studio); nenhuma
> chave vem no app; ele só propõe numa prévia que a pessoa aplica;
> toda resposta tem "relatar esta resposta", que abre o relato de
> configurações › sobre já preenchido com a resposta e a pergunta que a
> gerou; a pessoa confere e envia por e-mail ou issue no GitHub. E-mail (IMAP, só
> leitura: a caixa é aberta só para leitura e nada fica marcado como lido
> no servidor), GitHub e busca: só depois de a pessoa cadastrar a conta ou a
> chave. "Instalar o Ollama": só com clique explícito, para rodar o
> assistente sem internet; baixa o instalador oficial da release do
> Ollama no GitHub, confere o SHA-256 e a assinatura Authenticode da
> Ollama e instala só para o usuário. Não é oferecido em nenhum outro
> lugar.
>
> **NOTAS TÉCNICAS** — O app (Tauri, WebView2) inicia um processo local
> incluído no pacote, `kami-backend.exe`, que serve a interface só em
> 127.0.0.1, numa porta aleatória, com token por sessão; nunca escuta em
> interface externa, então não aparece aviso do firewall. Senhas salvas
> são cifradas com chave no Gerenciador de Credenciais. Atualizações só
> pela Store (a consulta ao GitHub da versão do site fica desligada no
> pacote). "Iniciar com o Windows" usa a StartupTask do pacote
> (desligada por padrão). Quem tinha o Kami do site (.exe) recebe na
> primeira abertura uma cópia única desses dados, só com o app antigo
> fechado e sem alterar os arquivos originais.

---

## Restricted capabilities › runFullTrust (colar)

```text
Kami Desktop is a full-trust desktop (Win32) application built with Tauri; the whole app is the desktop process declared with EntryPoint Windows.FullTrustApplication, not a UWP app with a desktop extension. Full trust is needed because the app: (1) starts its bundled local backend, kami-backend.exe (Python, packaged with PyInstaller), as a child process that serves the UI on 127.0.0.1 only; (2) stores its SQLite database and automatic backups in the package's LocalState folder, and optionally copies weekly backups to a folder the user picks; (3) keeps the encryption key for saved passwords in Windows Credential Manager; (4) uses the system tray, toast notifications and the folder picker. It does not use FullTrustProcessLauncher and does not modify system settings.
```

### Tradução

> O Kami Desktop é um aplicativo desktop (Win32) full trust feito com
> Tauri; o app inteiro é o processo desktop declarado com EntryPoint
> `Windows.FullTrustApplication`, não um app UWP com extensão desktop.
> Precisa de full trust porque: (1) inicia o backend local incluído,
> `kami-backend.exe` (Python, empacotado com PyInstaller), como processo
> filho que serve a interface só em 127.0.0.1; (2) guarda o banco SQLite e
> as cópias automáticas na pasta LocalState do pacote e, se a pessoa
> quiser, copia as cópias semanais para uma pasta escolhida; (3) guarda a
> chave das senhas salvas no Gerenciador de Credenciais; (4) usa a
> bandeja, notificações e o seletor de pasta. Não usa
> FullTrustProcessLauncher e não altera configurações do sistema.

---

## Pendente antes de submeter

- O link da política só funciona depois que `docs/privacidade.html`
  chegar na `main` (o GitHub Pages publica a pasta `docs/` da `main`).
