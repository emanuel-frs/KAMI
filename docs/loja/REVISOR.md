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
3. Every screen works with no account: use the left menu (or Alt+1..Alt+9). Quick capture: press Alt+Q and type "$ 12.50 lunch today" (creates an expense) or "@ tomorrow 9am call" (creates a reminder). Ctrl+K searches everything.

FINANCIAL INFORMATION (policy 10.8.3)
Kami never requires financial account information. The finance screens are a manual ledger: the user types names (e.g. "My bank") and amounts. There is no bank, card or payment connection, no card or account numbers are requested, and no purchases happen in the app. Finances are one of five optional areas; the app works fully without them.

OPTIONAL FEATURES (OFF BY DEFAULT)
- AI assistant (generative AI, disclosed in the listing): disabled until the user configures their own provider in Settings > Assistant (cloud providers with the user's own API key, or a local model through Ollama / LM Studio). No key ships with the app. The assistant only proposes changes in a preview the user must apply. Users can report inappropriate output from Settings > About > "report a bug or share an idea" (sent by email or GitHub issue).
- Email (IMAP, read-only), GitHub repository status and web search: only after the user adds their own account or key.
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
> não" fecha. 3. Todas as telas funcionam sem conta: menu da esquerda (ou
> Alt+1..Alt+9). Captura rápida: Alt+Q e "$ 12.50 lunch today" (cria um
> gasto) ou "@ tomorrow 9am call" (cria um lembrete). Ctrl+K busca tudo.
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
> conteúdo impróprio se relata em configurações › sobre › "relatar um erro
> ou dar uma ideia" (e-mail ou issue no GitHub). E-mail (IMAP, só
> leitura), GitHub e busca: só depois de a pessoa cadastrar a conta ou a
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

- **Relato de conteúdo da IA (11.16):** hoje o caminho é o "relatar um
  erro ou dar uma ideia" de configurações › sobre. A regra pede "um meio
  de relatar conteúdo impróprio ao desenvolvedor" — isso atende no
  limite. Um botão "relatar esta resposta" em cada resposta do assistente
  deixaria isso claro para o certificador (decisão P-207).
- O link da política só funciona depois que `docs/privacidade.html`
  chegar na `main` (o GitHub Pages publica a pasta `docs/` da `main`).
