# Roteiro do Partner Center — Kami Desktop

Passo a passo da primeira submissão do **Kami Desktop** em
[partner.microsoft.com](https://partner.microsoft.com/dashboard) ›
Apps and games › Kami Desktop › **Start your submission**. Os nomes dos
campos estão em inglês, como aparecem no Partner Center (o painel também
existe em português; a ordem é a mesma).

Os campos e limites foram conferidos na documentação da Microsoft em
2026-12-15. Quando a documentação não confirma algo (o texto exato das
perguntas do questionário etário, por exemplo), isso está dito ao lado.

Textos para colar: [LISTAGEM.md](./LISTAGEM.md) (listagem) e
[REVISOR.md](./REVISOR.md) (notas para a certificação e `runFullTrust`).

---

## 0. Antes de começar

| Item | Como conferir |
|---|---|
| Nome reservado | ✅ "Kami Desktop" (M1, 2026-12-14) |
| Identidade do pacote | Product management › **Product identity**: `Package/Identity/Name` = `emanuel-frs.KamiDesktop`, `Publisher` = `CN=7860A6E5-22DE-46E1-A489-8D2EE1AC9E3F`, `PublisherDisplayName` = `emanuel-frs`. Têm que bater letra por letra com `packaging/msix/AppxManifest.xml` |
| Store ID | Na mesma página (um código como `9N…`). Anote: ele entra na página de download (LOJA-05) |
| Pacote | `kami-desktop-<versão>.msix` do workflow **Release** (artifact `msix-store`, LOJA-05). Vai **sem assinatura**: a Store assina depois da certificação |
| WACK | no resumo do mesmo job: resultado geral **PASS** (o teste opcional "Blocked executables" dá ✗ e é esperado — ver MANUTENCAO › M4) |
| Política de privacidade no ar | `https://emanuel-frs.github.io/KAMI/privacidade.html` abre (só depois do merge na `main`) |
| Capturas | `docs/loja/capturas/pt-BR/` e `docs/loja/capturas/en-US/` |
| Relato da IA (11.16) | ✅ "relatar esta resposta" em cada resposta do assistente (P-207). Entra a partir da 2.2.0: submeta essa versão ou uma mais nova |

A submissão pode ser salva e continuada depois; nada vai ao ar enquanto
você não clicar em **Submit to the Store**, e mesmo assim o item 6 abaixo
segura a publicação até você liberar.

---

## 1. Pricing and availability

| Campo | Obrigatório | O que marcar |
|---|---|---|
| **Markets** | sim | Todos os mercados (padrão). O app funciona offline e em 10 idiomas |
| **Audience** | sim | **Public audience** (padrão) |
| **Discoverability** | sim | **Make this product available and discoverable in the Microsoft Store** (padrão). Alternativa, se quiser um período só com link direto: "available but not discoverable" |
| **Schedule** | sim | Padrão (lançar assim que passar na certificação; nunca parar). Quem segura a publicação é o item 6 |
| **Base price** | sim | **Free** |
| **Free trial** | não | No free trial |
| **Sale pricing** | não | nenhum |
| **Organizational licensing** | não | padrão |

---

## 2. Properties

| Campo | Obrigatório | O que preencher |
|---|---|---|
| **Category** | sim | **Productivity** (não tem subcategoria). A Microsoft dá como exemplos "calendar management, task management, note-taking" |
| **Subcategory** | — | não existe para Productivity |
| **Secondary category** | não | deixe vazio. "Personal finance" chamaria mais atenção para a regra 10.8.3 sem trazer ganho |
| **Privacy policy URL** | sim para o Kami* | `https://emanuel-frs.github.io/KAMI/privacidade.html` |
| **Website** | não | `https://emanuel-frs.github.io/KAMI/` |
| **Support contact info** | não (só Xbox) | `https://github.com/emanuel-frs/KAMI/issues` (ou `kami.feedback@gmail.com`) |
| **Contact details** | só conta empresa | — |
| **Display mode** | não | nada marcado |
| **System requirements** | não | deixe em branco. Os requisitos em texto vão na listagem (campos suplementares) |

\* A regra 10.5.1 diz que apps desktop (Win32) "têm acesso inerente a
informação pessoal" e sempre precisam de política, mesmo sem coletar
nada.

**Product declarations** (caixas de seleção; texto exato da Microsoft):

| Declaração | Marcar? | Por quê |
|---|---|---|
| This product allows users to make purchases, but does not use the Microsoft Store commerce system | **não** | não há compra nenhuma no app |
| This product has been tested to meet accessibility guidelines | **não, por enquanto** | o Kami foi testado com axe-core e leitor de tela (Orca, no Linux), mas não com as ferramentas da Microsoft (Accessibility Insights, Narrador). A Microsoft pede para marcar só depois desses testes |
| Customers can install this product to alternate drives or removable storage | sim (padrão) | não atrapalha |
| Windows can include this product's data in automatic backups to OneDrive | sim (padrão) | é o backup do próprio Windows, ligado pela pessoa |
| This product supports pen and ink input | não | — |
| **This product incorporates generative AI features** | **sim** | obrigatório pela regra 11.16: o assistente gera texto com modelos de IA (opcional, provedor da pessoa) |

---

## 3. Age ratings (questionário IARC)

O questionário é da IARC e só abre dentro do Partner Center. A primeira
pergunta é a **categoria** do app; as seguintes dependem dela. A
Microsoft e a IARC **não publicam** o texto exato das perguntas, então a
tabela abaixo segue os temas que o questionário cobre, com a resposta
certa para o Kami e o motivo. Se uma pergunta vier com outra redação,
responda pelo motivo.

| Pergunta (tema) | Resposta | Motivo |
|---|---|---|
| Categoria do app | a opção de **app que não é jogo** mais próxima de produtividade/utilitário (não escolha "Game", "Social networking" nem "Communication") | é um organizador pessoal |
| Violência, medo, horror | não | — |
| Conteúdo sexual ou nudez | não | — |
| Linguagem ofensiva, humor grosseiro | não | os textos do app não têm |
| Drogas, álcool, tabaco | não | — |
| Jogo de azar, apostas, cassino simulado | não | o "jogo" é XP por tarefa real; não há aposta, sorteio pago nem moeda |
| Os usuários interagem ou trocam conteúdo entre si (chat, mensagens, compartilhamento) | **não** | não há outros usuários. O assistente de IA não é outro usuário; o e-mail é só leitura da própria caixa |
| Compartilha a localização da pessoa com outros | não | o app não usa localização |
| Compras de itens digitais | não | — |
| Acesso irrestrito à internet (navegador embutido, busca aberta) | não | links abrem no navegador do sistema; a busca opcional mostra resultados como lista |
| Gera conteúdo com IA (se perguntar) | **sim** | o assistente opcional gera texto; diga que é desligado por padrão e usa o provedor que a pessoa configura |
| Coleta ou compartilha dados pessoais (se perguntar) | não | nada vai para o desenvolvedor |

Depois: **Save and generate**. O resultado esperado é a classificação
mais baixa (Livre / 3+ / Everyone); se vier algo maior, revise as
respostas pelo botão **Edit**. A classificação tem que continuar certa
nas próximas versões (regra 11.11.2): se um dia entrar algo social, o
questionário é refeito.

---

## 4. Packages

| Campo | O que fazer |
|---|---|
| **App package** | arraste o `kami-desktop-<versão>.msix`. O Partner Center confere identidade, versão e capacidades na hora |
| Versão | `X.Y.Z.0` (o último número é da Store e tem que ser 0 — o `gerar_msix.ps1` já faz assim) |
| **Device family availability** | só **Windows 10/11 Desktop** (o pacote é `Windows.Desktop`, mínimo 10.0.19041) |

Se o upload reclamar de `Publisher` ou `Name`, o manifesto não bate com a
página de identidade (item 0).

---

## 5. Store listings

Clique em **Manage additional languages** e deixe só os dois idiomas do
pacote: **Portuguese (Brazil)** e **English (United States)**. Para cada um:

| Campo | Obrigatório | Limite | Fonte |
|---|---|---|---|
| **Description** | sim | 10.000 | LISTAGEM.md › Descrição |
| **What's new in this version** | não | 1.500 | deixe vazio na 1ª submissão |
| **Product features** | não | 20 itens × 200 | LISTAGEM.md › Recursos |
| **Screenshots** | sim (≥ 1) | até 10, legenda 200 | ver abaixo |
| **Store logos** | não para app desktop | — | ver abaixo |
| **Trailers** | não | — | nenhum |
| **Short title** | não | 50 | `Kami` |
| **Sort title** | não | 255 | vazio |
| **Voice title** | não | 255 | `Kami Desktop` |
| **Short description** | não (recomendado) | 1.000 (ideal ≤ 270) | LISTAGEM.md |
| **Additional system requirements** | não | 11 × 200 (mín. e recom.) | LISTAGEM.md |
| **Search terms** | não | 7 termos (regra 10.1.3) | LISTAGEM.md |
| **Copyright and trademark info** | não | — | `© 2026 emanuel-frs` |
| **Additional license terms** | não | — | LISTAGEM.md |
| **Developed by** | não | — | `emanuel-frs` |

### Capturas de tela (desktop)

Exigência da Microsoft: **PNG**, no mínimo **1366 × 768** (4K 3840 × 2160
também vale), até **50 MB** cada, **1 obrigatória, até 10**, 4 ou mais
recomendadas; o conteúdo importante nos dois terços de cima, e sem logos
ou frases de marketing por cima. Legenda de até 200 caracteres.

As do Kami: **1920 × 1080**, dados fictícios (`scripts/seed_demo.py`),
interface no idioma da listagem.

| Arquivo | Tela | Legenda |
|---|---|---|
| `01-nucleo.png` | Núcleo | LISTAGEM.md, legenda 1 |
| `02-financas.png` | Finanças | legenda 2 |
| `03-aprendizado.png` | Aprendizado | legenda 3 |
| `04-metas.png` | Metas | legenda 4 |
| `05-calendario.png` | Calendário | legenda 5 |
| `06-notas.png` | Organização › notas | legenda 6 |

(As capturas antigas de `docs/media/screenshot/` têm 1366 × 734 e não
servem: ficam abaixo dos 768 de altura.)

### Imagens da Store

| Imagem | Tamanho | Para o Kami |
|---|---|---|
| **1:1 App tile icon** | 300 × 300 PNG | recomendado ("strongly recommended"). Sem ele a Store usa o ícone do pacote. Arquivo: `docs/loja/capturas/icone-300.png` |
| 16:9 Super hero art | 1920 × 1080 ou 3840 × 2160 PNG, sem texto | opcional; aparece no topo da página do app. Pode ficar para depois |
| 2:3 Poster art, 1:1 Box art | — | só para jogos e Xbox |

---

## 6. Submission options

| Campo | O que fazer |
|---|---|
| **Publishing hold options** | **Don't publish this submission until I select Publish now**. Assim, passar na certificação não publica sozinho: você decide quando |
| **Notes for certification** | REVISOR.md › Notes for certification |
| **Restricted capabilities › runFullTrust** | REVISOR.md › runFullTrust. Sem essa justificativa a submissão falha |
| **Submission notification audience** | padrão |

---

## 7. Enviar e acompanhar

1. **Submit to the Store**. A certificação leva **até 3 dias úteis**
   (segurança, Windows App Certification Kit e revisão de conteúdo).
2. Se reprovar, o relatório diz a regra; corrija e reenvie (não é preciso
   recomeçar a submissão).
3. Aprovado com o "hold" ligado: **Publish now** quando você quiser. A
   página costuma aparecer em ~15 minutos. Depois de começar a publicar,
   não dá para cancelar.
4. Depois de publicado: o link `https://apps.microsoft.com/detail/<Store ID>`
   entra no botão da página de download (LOJA-05).

### Próximas versões (M4)

Cada release estável gera o `.msix` no workflow; no Partner Center:
**Update** na submissão → trocar o pacote → **What's new** com o resumo do
CHANGELOG → enviar. A conta individual não tem envio automático (a CLI da
Store exige Entra ID).
