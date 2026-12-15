# Listagem da Microsoft Store — Kami Desktop

Textos para colar em **Partner Center › Store listings**, uma listagem por
idioma do pacote (`pt-BR` e `en-US`, os dois idiomas do `AppxManifest.xml`).
Limites conferidos na documentação da Microsoft em 2026-12-15; a contagem
de caracteres de cada campo está ao lado.

Regras que estes textos seguem:

- **10.1 (descrição fiel):** nada que o Kami não faz; sem sincronização,
  celular ou macOS; o que é opcional aparece como opcional.
- **10.8.3 (conta individual):** a função principal não exige informação
  financeira. O texto diz que o Kami **não conecta banco nem cartão**.
- **11.16 (IA generativa):** o uso de IA aparece na descrição (opcional,
  desligada por padrão, provedor escolhido pela pessoa).
- **Nome:** "Kami Desktop" é o nome na Store. Dentro do texto o app é "o
  Kami", que é como ele se chama na janela.

---

## pt-BR

### Descrição (obrigatório · até 10.000 caracteres · ~2.400 usados)

```text
O Kami junta carreira, finanças, estudos, metas e hábitos num app só, e transforma a sua organização num jogo: cada coisa que você registra dá XP em um de cinco atributos de vida (Carreira, Finanças, Aprendizado, Organização e Metas), sobe de nível e libera conquistas.

Tudo fica no seu computador. Não existe conta, servidor nem assinatura, e o Kami não conecta banco nem cartão: contas, cartões e lançamentos são nomes e valores que você mesmo digita.

O QUE TEM
• Núcleo: os cinco atributos com XP e nível, 50 conquistas automáticas, conquistas que você cria e um painel de widgets que você arruma.
• Hábito do dia a dia: sequência de dias, missões diárias e semanais e avisos quando um atributo fica parado.
• Finanças: renda recorrente no dia útil certo (com os feriados de mais de 70 países, como Brasil, Estados Unidos, Alemanha, França, Japão e Coreia; nos outros, conta de segunda a sexta), contas fixas, dívidas, assinaturas, compras parceladas, cartões e a visão do mês comparada com o anterior.
• Aprendizado: trilhas de estudo com marcos, roadmap e mapa de atividade.
• Metas: financeira, saúde, leitura, hábito, estudo, com peso no XP.
• Organização: notas com editor visual, tags e notas trancadas, caixa de entrada, links, hábitos e lembretes com notificação do sistema.
• Captura rápida (Alt+Q): "$ 32,90 farmácia ontem" abre um gasto já preenchido e "@ amanhã 9h ligar pro banco", um lembrete; é só conferir e salvar. Ctrl+K busca em tudo.
• Carreira e calendário: linha do tempo de cargos, formação e salário; calendário com contas, parcelas, metas e eventos.
• Visual de terminal antigo, com uma cor de destaque que você escolhe, efeitos e bipes 8-bit (dá pra desligar).
• 10 idiomas: português, inglês, espanhol, francês, italiano, alemão, chinês, japonês, coreano e hindi.
• Acessível pelo teclado e por leitor de tela, com zoom de toda a interface.

OPCIONAL (DESLIGADO ATÉ VOCÊ LIGAR)
• Assistente de IA generativa: um chat que responde sobre os seus dados e propõe ações numa prévia que você revisa antes de aplicar. Usa um provedor escolhido por você, na nuvem ou no seu computador (com Ollama ou LM Studio a conversa não sai da máquina). Você decide o que ele pode ler e vê tudo o que foi enviado; um clique em uma resposta imprópria abre o relato já preenchido para você enviar ao desenvolvedor. Nenhuma chave vem com o app.
• Leitura do seu e-mail (IMAP), status dos seus repositórios do GitHub e busca na web.

SEGURANÇA E BACKUP
PIN opcional para abrir o app, banco cifrado opcional, senhas salvas cifradas (a chave fica no Gerenciador de Credenciais do Windows), backup exportado com senha e cópias automáticas semanais.

IMPORTANTE: desinstalar o Kami Desktop apaga os seus dados, porque eles ficam na pasta do app. No primeiro uso, o Kami sugere uma pasta extra para as cópias automáticas (um pendrive ou uma pasta sincronizada) — escolha uma para não perder nada.

Já usa o Kami instalado pelo site? Na primeira abertura, o Kami Desktop copia os seus dados uma única vez, com o Kami antigo fechado, sem alterar o original.

O Kami é um projeto pessoal, feito e mantido por uma pessoa. Não tem versão para celular nem sincronização entre computadores. Erros e ideias: configurações › sobre, ou github.com/emanuel-frs/KAMI.
```

### Novidades desta versão (opcional · até 1.500 caracteres)

Deixe **em branco na primeira submissão** (recomendação da Microsoft). Nas
próximas, use o resumo da versão no CHANGELOG. Texto pronto para a 2.2.0,
se quiser preencher mesmo assim:

```text
Primeira versão na Microsoft Store. Atualizações chegam pela própria Store. Se você já usava o Kami do site, os seus dados são copiados na primeira abertura.
```

### Recursos do produto (opcional · até 20 itens · 200 caracteres cada · sem marcador)

```text
Cinco atributos de vida com XP, níveis e 50 conquistas
Finanças pessoais sem conectar banco: renda com dia útil, contas fixas, dívidas, parcelas e cartões
Trilhas de estudo com marcos, roadmap e mapa de atividade
Metas com peso no XP, hábitos com sequência e lembretes com notificação
Notas com editor visual, tags e notas trancadas pelo PIN
Captura rápida com Alt+Q e busca em tudo com Ctrl+K
Dados só no seu computador: sem conta, sem servidor, sem telemetria
Assistente de IA opcional, com o provedor que você escolher, inclusive no seu computador
PIN, banco cifrado e backup com senha, todos opcionais
10 idiomas e uso completo pelo teclado e por leitor de tela
```

### Campos suplementares

| Campo | Limite | Texto |
|---|---|---|
| Título curto | 50 | `Kami` |
| Título para ordenação | 255 | (vazio) |
| Título por voz | 255 | `Kami Desktop` |
| Descrição curta | 1.000 (melhor até 270) | ver abaixo |
| Requisitos adicionais (mínimo) | 11 itens · 200 cada | `Windows 10 versão 2004 (build 19041) ou mais novo, 64 bits` |
| Requisitos adicionais (recomendado) | 11 itens · 200 cada | `Para a IA no computador (opcional): 8 GB de memória ou mais` |

Descrição curta (~250 caracteres):

```text
Organize carreira, finanças, estudos, metas e hábitos como um jogo, com XP, níveis e conquistas. Tudo fica no seu computador: sem conta, sem servidor e sem conectar banco. Assistente de IA opcional, com o provedor que você escolher.
```

### Palavras de busca (até 7)

```text
organização pessoal
finanças pessoais
metas
hábitos
produtividade
gamificação
notas
```

### Direitos autorais e marca

```text
© 2026 emanuel-frs
```

### Termos de licença adicionais

```text
O Kami é distribuído pela Kami Source-Available License (Personal Use): uso pessoal e não comercial. Texto completo: https://github.com/emanuel-frs/KAMI/blob/main/LICENSE
```

### Legendas das capturas (até 200 caracteres cada)

Na ordem dos arquivos em `docs/loja/capturas/pt-BR/`:

1. `01-nucleo.png` — `O núcleo: cinco atributos de vida com XP e nível, missões do dia e conquistas.`
2. `02-financas.png` — `Finanças digitadas por você, sem conectar banco: renda, contas, cartões e o mês comparado com o anterior.`
3. `03-aprendizado.png` — `Trilhas de estudo com marcos e mapa de atividade.`
4. `04-metas.png` — `Metas com progresso e peso no XP.`
5. `05-calendario.png` — `Calendário com contas, parcelas, metas e seus eventos.`
6. `06-notas.png` — `Notas com editor visual, tags e caixa de entrada da captura rápida.`

---

## en-US

### Description (required · up to 10,000 characters · ~2,300 used)

```text
Kami brings your career, finances, studies, goals and habits into one app and turns getting organized into a game: everything you record earns XP in one of five life attributes (Career, Finances, Learning, Organization and Goals), levels up and unlocks achievements.

Everything stays on your computer. There's no account, server or subscription, and Kami doesn't connect to any bank or card: accounts, cards and transactions are names and amounts you type yourself.

WHAT'S INSIDE
• Core: the five attributes with XP and levels, 50 automatic achievements, achievements you create, and a widget dashboard you arrange.
• Daily habit loop: day streaks, daily and weekly missions, and a heads-up when an attribute goes quiet.
• Finances: recurring income on the right business day (with the holidays of more than 70 countries, such as Brazil, the United States, Germany, France, Japan and Korea; elsewhere it counts Monday to Friday), fixed bills, debts, subscriptions, installments, cards and a monthly view compared with the month before.
• Learning: study tracks with milestones, a roadmap and an activity heatmap.
• Goals: financial, health, reading, habit and study goals, weighted in XP.
• Organization: notes with a visual editor, tags and locked notes, an inbox, links, habits and reminders with system notifications.
• Quick capture (Alt+Q): "$ 32.90 pharmacy yesterday" opens an expense already filled in and "@ tomorrow 9am call the bank" a reminder; just check and save. Ctrl+K searches everything.
• Career and calendar: a timeline of positions, education and salary; a calendar with bills, installments, goals and events.
• A retro terminal look with an accent color you pick, effects and 8-bit beeps (you can turn them off).
• 10 languages: Portuguese, English, Spanish, French, Italian, German, Chinese, Japanese, Korean and Hindi.
• Works with the keyboard and screen readers, with zoom for the whole interface.

OPTIONAL (OFF UNTIL YOU TURN IT ON)
• Generative AI assistant: a chat that answers about your data and proposes actions in a preview you review before applying. It uses a provider you choose, in the cloud or on your computer (with Ollama or LM Studio the conversation doesn't leave your machine). You decide what it can read and see everything that was sent, and one click on an inappropriate response opens a prefilled report for you to send to the developer. No key ships with the app.
• Reading your email (IMAP), the status of your GitHub repositories, and web search.

SECURITY AND BACKUP
Optional PIN to open the app, optional encrypted database, saved passwords encrypted (the key is kept in Windows Credential Manager), password-protected backup export and weekly automatic copies.

IMPORTANT: uninstalling Kami Desktop deletes your data, because it lives in the app's folder. On first use, Kami suggests an extra folder for the automatic copies (a USB drive or a synced folder) — pick one so you don't lose anything.

Already using Kami installed from the website? On first launch, Kami Desktop copies your data once, with the old Kami closed, without changing the original.

Kami is a personal project, made and maintained by one person. There's no mobile version and no sync between computers. Bugs and ideas: settings › about, or github.com/emanuel-frs/KAMI.
```

### What's new in this version (optional · up to 1,500 characters)

Leave **blank on the first submission** (Microsoft's recommendation).
Ready text for 2.2.0 if you'd rather fill it:

```text
First release on the Microsoft Store. Updates now arrive through the Store. If you already used Kami from the website, your data is copied on first launch.
```

### Product features (optional · up to 20 · 200 characters each · no bullets)

```text
Five life attributes with XP, levels and 50 achievements
Personal finances without linking a bank: income on business days, bills, debts, installments and cards
Study tracks with milestones, a roadmap and an activity heatmap
Weighted goals, habits with streaks and reminders with notifications
Notes with a visual editor, tags and PIN-locked notes
Quick capture with Alt+Q and search everything with Ctrl+K
Data only on your computer: no account, no server, no telemetry
Optional AI assistant with the provider you choose, including one on your computer
PIN, encrypted database and password-protected backup, all optional
10 languages and full keyboard and screen reader support
```

### Supplemental fields

| Field | Limit | Text |
|---|---|---|
| Short title | 50 | `Kami` |
| Sort title | 255 | (blank) |
| Voice title | 255 | `Kami Desktop` |
| Short description | 1,000 (best under 270) | see below |
| Additional system requirements (minimum) | 11 items · 200 each | `Windows 10 version 2004 (build 19041) or later, 64-bit` |
| Additional system requirements (recommended) | 11 items · 200 each | `For on-device AI (optional): 8 GB of memory or more` |

Short description (~240 characters):

```text
Organize your career, finances, studies, goals and habits like a game, with XP, levels and achievements. Everything stays on your computer: no account, no server, no bank linking. Optional AI assistant with the provider you choose.
```

### Search terms (up to 7)

```text
personal organizer
personal finance
goal tracker
habit tracker
productivity
gamification
notes
```

### Copyright and trademark info

```text
© 2026 emanuel-frs
```

### Additional license terms

```text
Kami is distributed under the Kami Source-Available License (Personal Use): personal, non-commercial use. Full text: https://github.com/emanuel-frs/KAMI/blob/main/LICENSE
```

### Screenshot captions (up to 200 characters each)

In the order of the files in `docs/loja/capturas/en-US/`:

1. `01-nucleo.png` — `The core: five life attributes with XP and levels, daily missions and achievements.`
2. `02-financas.png` — `Finances you type in, no bank linking: income, bills, cards and the month compared with the last one.`
3. `03-aprendizado.png` — `Study tracks with milestones and an activity heatmap.`
4. `04-metas.png` — `Goals with progress and XP weight.`
5. `05-calendario.png` — `A calendar with bills, installments, goals and your events.`
6. `06-notas.png` — `Notes with a visual editor, tags and the quick-capture inbox.`
