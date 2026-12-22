# Changelog

Todas as mudanças notáveis do Kami são documentadas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
versionamento por [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [2.3.0] - 2026-12-22

_No Linux, o Kami passa a ser instalado e atualizado como os apps conhecidos: um comando curto adiciona o repositório do Kami, e as versões novas chegam junto com as atualizações do sistema. Também corrige a lista de países com feriados._

### Novo
- Linux: repositório próprio do Kami para o `dnf` (Fedora) e o `apt` (Debian e Ubuntu), com os pacotes e os índices assinados com a chave do Kami (fingerprint `AFC8 A8C2 99EC 0378 1514 DF1C BAD3 8D2C 86B7 1B9B`). Com ele, a versão nova chega pelo `sudo dnf upgrade`, pelo `sudo apt upgrade` ou pelo app de atualizações da sua distribuição
- Linux: instalação por um comando curto, sem passar pelo GitHub: `curl -fsSL https://emanuel-frs.github.io/KAMI/install.sh | sh`. No Fedora, Debian e Ubuntu ele confere a chave, adiciona o repositório e instala; no Arch e nas outras distribuições segue como antes (receita do Arch ou AppImage). Se você já tem o Kami pelo `.rpm` ou `.deb` da Release, rodar o comando passa a sua instalação para o repositório, sem perder nada. `--uninstall` remove também o repositório e a chave
- Linux: com o repositório adicionado, o Kami aparece na busca do app de programas (GNOME Software, KDE Discover)

### Mudado
- aviso de versão nova: instalado pelo repositório, o Kami só avisa que a versão nova chega pelas atualizações do sistema (sem o "atualizar agora"). Instalado pelo `.rpm` ou `.deb` da Release, o aviso mostra o comando que adiciona o repositório; nada muda no sistema sem você rodar
- o `.rpm` sai assinado com GPG (o `rpm -K` mostra `digests signatures OK`)

### Corrigido
- configurações › aparência › país (feriados): China e Malásia apareciam como países com feriados, mas o calendário deles na biblioteca do Kami só vai até 2023 e 2024; nos anos seguintes o dia útil já era contado de segunda a sexta. Agora a lista só mostra os países cujo calendário cobre este ano e o próximo


## [2.2.0] - 2026-12-15

_O Kami fica pronto para a Microsoft Store, como "Kami Desktop", instalado e atualizado pela própria Store; ele chega lá depois da certificação da Microsoft. Quem usa o instalador do site ou o Linux recebe a correção do e-mail, as traduções que faltavam e o "relatar esta resposta" no assistente._

### Novo
- Kami Desktop, a edição do Kami para a Microsoft Store: o mesmo app, instalado e atualizado pela Store. Os dados ficam na pasta do app, que o Windows apaga ao desinstalar; no primeiro uso, o Kami sugere uma pasta extra para as cópias automáticas (um pendrive ou uma pasta sincronizada) e explica por quê
- Kami Desktop: se você já usava o Kami do instalador do site, os seus dados são copiados uma única vez, só com o Kami antigo fechado. A cópia é tudo ou nada (se falhar, avisa e deixa tentar de novo), nunca sobrescreve o que já está no Kami Desktop e não altera os arquivos originais
- Kami Desktop: "iniciar com o Windows" usa o recurso de inicialização da própria Store, e configurações › sobre explica que as atualizações vêm por ela
- assistente: "relatar esta resposta" em cada resposta abre o relato de configurações › sobre já preenchido com a resposta, a sua pergunta e o provedor. Nada é enviado antes de você conferir e clicar em enviar
- política de privacidade publicada em português e inglês, com tudo o que sai do seu computador e quando: https://emanuel-frs.github.io/KAMI/privacidade.html (link também no rodapé da página de download)

### Corrigido
- e-mail: sincronizar a caixa de entrada marcava no servidor as mensagens mais recentes como lidas — elas apareciam lidas também no webmail e no celular. Agora o Kami abre a caixa só para leitura e não muda nada no servidor. As mensagens que já tinham sido marcadas como lidas antes continuam lidas
- traduções: o peso das metas ("alto", "épico"), o "+ nota" das notas vinculadas e o status no calendário ("pendente", "paga") apareciam em português nos outros idiomas


## [2.1.1] - 2026-12-14

_Instalação no Linux por um comando e uma correção de segurança numa biblioteca do app; nada muda no uso._

### Novo
- Linux: o Kami instala com um comando só, que descobre a sua distribuição (Debian/Ubuntu, Fedora, Arch ou outra, com o AppImage) e confere o SHA-256 antes de instalar: `curl -fsSL https://raw.githubusercontent.com/emanuel-frs/KAMI/main/scripts/install.sh | sh`. A página de download mostra o mesmo comando

### Mudado
- Arch: a receita (`PKGBUILD`) publicada traz a versão e o SHA-256 do pacote fixos — o `makepkg` confere sozinho —, instala a biblioteca da bandeja (`libayatana-appindicator`), que faltava, e a licença em `/usr/share/licenses/kami-bin/`
- os pacotes `.deb` e `.rpm` passam a trazer o arquivo de licença

### Segurança
- biblioteca de leitura de JSON do app (`serde_json`) atualizada para a 1.0.157, com as correções de RUSTSEC-2026-0649, -0650 e -0659 (o Kami só lê nela o JSON dele e o aviso de versão nova, que é assinado; o risco era baixo)


## [2.1.0] - 2026-11-27

_O assistente agora alcança quase tudo no Kami, e a aparência ficou sua: cores, paletas (inclusive de fundo claro), texturas e as cores da Kami, liberadas aos poucos pelo nível._

### Novo
- assistente: agora alcança o resto do Kami pelo mesmo cartão de aprovação — contas fixas, assinaturas, compras parceladas, dívidas, fontes de renda, transferências, conquistas personalizadas, ações do núcleo (com xp), carreira (cargos, formações, salários, interesses) e repositórios do GitHub: criar, alterar e apagar, com desfazer
- assistente: um resumo financeiro colado vira cada coisa no lugar certo — o aluguel vira conta fixa, o salário vira renda, a Netflix vira assinatura, "10x de 300" vira compra parcelada — em vez de lançamentos avulsos
- assistente: pagar uma conta fixa, assinatura ou dívida, marcar uma renda como recebida, contribuir pra uma meta e transferir entre contas, só quando você pede com todas as letras; o cartão mostra a conta e o valor e avisa que mexe no saldo, e desfazer devolve saldo, fatura e xp
- assistente: eventos do calendário com "repete até" e aviso antes
- conquistas personalizadas podem ser editadas (nome e regra); a regra nova vale na hora
- organização: segure e arraste uma aba pra mudar a ordem (ou Shift + ← / → na aba focada); a primeira é a que abre ao entrar na tela
- configurações › assistente: nova área que ele pode ler, carreira
- aparência personalizável: os temas de terminal viraram peças que o nível libera aos poucos — texto tingido pela cor de destaque (nível 3), cor de destaque livre (4), textura crt (5), cores do calendário por tipo (6), paleta âmbar e paleta própria com fundo, superfície e borda (8), cor do texto e modo avançado com cada tom (10), texturas grade e pontilhado (12). Quem já usava fósforo, crt ou âmbar continua com o mesmo visual
- a Kami nas suas duas cores: preenchimento e contorno do avatar (a partir do nível 4, junto com a cor livre); o ícone do app, quando ligado, usa as mesmas duas cores — qualquer cor, não só as 9 prontas
- textura: escolha onde ela aparece (fundo da tela, menu lateral, componentes — uma, duas ou as três) e ajuste espaçamento, espessura (ou tamanho do ponto) e intensidade de cada uma. Desligar a textura é sempre livre
- paletas de fundo claro funcionam: o Kami ajusta sozinho os tons apagados, as cores de entrada/saída/aviso e as do calendário até ficarem legíveis (dá pra desligar o ajuste), e mostra o contraste de cada cor
- "voltar ao padrão" em cada seção e em cada cor da aparência, e "restaurar todas as cores"
- seletor de cor próprio (matiz, saturação, luz e hex), igual em todo sistema
- apresentação: além da cor, dá pra escolher a textura da tela (linhas ou lisa), com a Kami já na cor escolhida, e ela conta o que o nível libera depois

### Mudado
- configurações › aparência ficou em três abas: geral (idioma, datas, moeda, tamanho da tela, widgets, efeitos, sons, título), cores e textura
- a aparência vai junto no backup; um backup de antes desta versão volta com o tema que tinha
- com o PIN ligado, a abertura do Kami toca primeiro e a tela do PIN aparece quando ela termina (ou quando você a pula), em vez de abrir por cima dela

### Corrigido
- assistente no computador (Ollama): as respostas saíam cortadas em uma ou duas letras sempre que ele precisava ler seus dados — o Ollama abria o modelo com pouco contexto e cortava o começo do pedido. Agora o Kami conversa com o Ollama pela API dele e pede o contexto de que precisa, e tenta de novo quando o Ollama não consegue ler o pedido de ferramenta que o modelo escreveu


## [2.0.2] - 2026-11-27

### Novo
- assistente: além de criar, agora ele propõe mexer no que já existe — alterar (nome, datas, valor, alvo, prazo, situação da trilha ou do hábito…), apagar, concluir ou reabrir (módulo, tarefa, o hábito de hoje), reordenar os módulos de uma trilha e pôr um módulo novo numa trilha que já existe. Tudo passa pelo mesmo cartão de aprovação, que mostra o "antes" de cada alteração
- assistente: "desfazer" também vale pras edições — o que foi alterado volta ao que era e o que foi apagado volta com o histórico e o xp exatos (um lançamento apagado volta refazendo o saldo)
- assistente: salvar, alterar e apagar links

### Mudado
- o tamanho mínimo de um widget continua sendo o conteúdo, mas agora tem um limite (o tamanho da galeria de conquistas; menor nos widgets estreitos): um widget de lista longa (compras parceladas com muitas compras, ainda mais com o zoom baixo) não ocupa mais a tela inteira sem poder diminuir. Passando do limite, o resto rola por dentro; no compras parceladas, a lista de compras e a fatura do mês rolam cada uma. O jeito antigo (sempre do tamanho do conteúdo, sem limite) virou uma opção em configurações › aparência › tamanho dos widgets, desligada
- os widgets não esticam mais pra alinhar com o vizinho: cada um fica do tamanho dele, o de baixo fica logo abaixo do mais baixo dos que estão em cima, e o vão que sobra embaixo de um widget mais curto é ocupado pelo primeiro widget que couber nele

### Corrigido
- os filtros de registros financeiros e de assinaturas abriam a lista de opções do sistema, fora do visual do Kami; agora usam a mesma lista dos outros formulários
- campos de data e hora ficavam um pouco mais altos que os outros campos (no Linux); agora têm a mesma altura
- aprendizado: a lista de trilhas ficava mais alta que o quadro dos módulos ao lado; agora as duas colunas têm a mesma altura e a lista rola por dentro
- dependências: `url` 2.5.9 e `cookie` 0.18.3, com correções de segurança (RUSTSEC-2026-0592, RUSTSEC-2026-0594)


## [2.0.1] - 2026-11-09

_**Fedora (`.rpm`):** se "atualizar agora" falhar com "Failed to install package", instale esta versão uma vez pelo terminal — baixe o `.rpm` em github.com/emanuel-frs/KAMI/releases e rode `sudo dnf install ./kami-2.0.1-linux-x86_64.rpm`. Seus dados ficam onde estão. Daí em diante o botão funciona._

### Corrigido
- atualizar pelo app no `.rpm` falhava no Fedora com "Failed to install package": o rpm do Fedora atual recusa pacotes sem assinatura GPG. Agora o Kami instala o pacote depois de conferir a assinatura própria das atualizações, como já fazia, e o rpm segue conferindo a integridade dele. Se a instalação não acontece (janela de senha fechada, senha recusada), o aviso diz o motivo no seu idioma e como instalar à mão
- depois de uma atualização que não deu certo, a faixa vermelha "o backend do kami parou" ficava na tela mesmo com tudo funcionando; agora o Kami volta a falar com o backend sozinho, sem faixa


## [2.0.0] - 2026-11-08

_O Kami completo: organização, finanças, estudos e metas como um jogo, em 10 idiomas, com um assistente de IA opcional que pode rodar no seu computador — e, nesta versão, acessível pelo teclado, mais rápido com anos de dados e com um jeito de relatar erros pelo próprio app._

### Da 1.9 à 2.0

- **Organização.** Notas com editor visual, tags e notas trancadas; captura rápida (`Alt+Q`) que entende gasto, nota, evento e lembrete numa linha; busca em tudo e comandos (`Ctrl+K`); hábitos com tela própria; lembretes com notificação do sistema; datas no formato do país. As telas passaram a se organizar sozinhas em faixas alinhadas, cada uma com um layout padrão.
- **Confiabilidade e atualização.** Quando algo dá errado, o Kami mostra um código que também está no log e se recupera sozinho se o backend cair. O banco é copiado antes de cada atualização (e volta sozinho se ela falhar), toda semana e antes de importar ou apagar tudo. O próprio app avisa de versão nova e instala quando você pede, conferindo a assinatura; desinstalar não deixa rastro.
- **Segurança.** PIN opcional para abrir o app, backup exportado com senha, senhas salvas protegidas por uma chave no cofre do sistema, limites em toda entrada da API, auditoria das dependências em todo PR e banco cifrado em disco opcional.
- **Idiomas.** Português, inglês, espanhol, francês, italiano, alemão, chinês, japonês, coreano e hindi, com a moeda e o país dos feriados escolhidos por você.
- **Assistente de IA.** Opcional e desligado por padrão, com o provedor que você escolher, na nuvem ou no seu computador (o Kami recomenda o modelo e instala o Ollama oficial). Lê os seus dados pelas áreas que você libera, propõe ações numa prévia que você edita e desfaz, e recebe as contas já feitas pelo próprio Kami, que mostra os números num quadro e confere os da resposta. Os avisos do sino são regras locais, sem IA.

### Adicionado
- o assistente agora recebe pronto, do próprio Kami, o que concluir sobre contas a vencer (quanto está em aberto, o que venceu, o que vence na semana e se o dinheiro nas contas cobre), hábitos (o que falta hoje, sequências em risco, a maior e o mais fraco) e aprendizado (o próximo marco de cada trilha, as paradas e a mais perto do fim); e mostra esses números num quadro, como já fazia com metas e finanças
- tamanho da tela: Ctrl + e Ctrl − aumentam ou diminuem tudo no Kami, de 50% a 200%, e Ctrl 0 volta ao normal; também em configurações › aparência. Fica guardado neste computador. Com zoom alto ou a janela estreita (meia tela), o menu da esquerda vira um botão na barra de título que o abre por cima
- relatar um erro ou dar uma ideia em configurações › sobre: você escreve, escolhe se vai junto o diagnóstico (versão, sistema e o fim do log, sem dados pessoais) e envia direto do Kami, pela conta de e-mail que você ligou em organização › e-mail (sem conta ligada, o Kami leva até lá ou abre o seu programa de e-mail já preenchido), ou pelo GitHub, numa issue já preenchida. Nada sai antes do seu clique

### Removido
- o aviso "confira" embaixo das respostas do assistente (valor ou data fora dos dados): acusava mais coisa certa escrita de outro jeito do que erro de verdade, e os números certos já aparecem no quadro do Kami

### Corrigido
- acessibilidade pelo teclado e leitor de tela: os ícones de ação (editar, remover), abas e filtros que não eram botões passam a ser alcançados pelo Tab e acionados com Enter ou Espaço, com nome para o leitor de tela; setas de mês, seletores e o campo da captura rápida ganharam nome; as listas com rolagem (conquistas, eventos do dia) dá para rolar pelo teclado; e textos pequenos na cor de destaque ou bem apagados ficaram com contraste suficiente em qualquer cor escolhida

- leitor de tela (Orca): o Kami aberto de um terminal do VS Code ficava invisível para ele; avisos não eram lidos; e a resposta do assistente agora é lida ao terminar, com pausas entre os trechos — as mensagens da conversa viram itens navegáveis (Tab, Page Up/Down; digitar ou Esc volta para a caixa)
- com zoom: os widgets com altura escolhida não ficam mais altos depois de aumentar e voltar o zoom, e abaixo de 100% o "pular para o conteúdo" não aparece no topo nem os avisos ficam um sobre o outro
- o assistente consulta os dados de novo a cada pergunta (antes repetia, na mesma conversa, um resultado antigo) e não mostra mais códigos de ícone inventados (":todinho:")

### Segurança
- revisão de segurança do código todo para a 2.0: o seletor de cargo do registro de salário passou a escapar o texto, e a política de conteúdo da janela ganhou `object-src`, `base-uri` e `form-action`. As auditorias de dependências (Python, JavaScript e Rust) deram zero vulnerabilidades; os avisos que sobram, de bibliotecas do Tauri no Linux, estão no SECURITY.md
- Dependabot e auditoria de dependências passam a rodar uma vez por mês (a auditoria continua em todo PR)

### Documentação
- o formato do export (com e sem senha), com um trecho em Python para abrir o arquivo com senha sem o Kami: docs/FORMATO-DO-EXPORT.md
- as decisões do projeto e o porquê de cada uma: docs/DECISOES.md
- README em inglês atualizado com tudo o que entrou desde a 1.16, e "limites conhecidos" no lugar do roadmap

### Alterado
- com muitos anos de lançamentos, as telas e o calendário buscam o mês pelo índice do banco (o calendário do mês, com 20 mil lançamentos, caiu de 160 ms para 11 ms)
- instalação nova começa sem fonte de renda: as duas fontes de exemplo ("parte 1" e "parte 2") que vinham cadastradas saem. Quem já tinha e nunca mexeu nem recebeu nada nelas também as perde na atualização; quem editou ou usou fica com elas

## [1.18.0] - 2026-11-02

_O assistente pode rodar no seu computador, sem nada sair dele — o Kami recomenda o modelo, instala o Ollama e mostra os seus números do jeito que leu —, e o banco pode ficar cifrado em disco._

### Adicionado
- IA no computador (configurações › assistente): o Kami mostra o que a máquina tem (memória, disco, sistema, processador e placa de vídeo) e recomenda um modelo que cabe nela, com quanto baixa, quanto ocupa e quanta memória usa. Com o Ollama aberto, dá para baixar o modelo com andamento (e cancelar), conectar com um clique em "usar" e remover; com o LM Studio aberto, dá para conectar os modelos dele. Modelos que não usam ferramentas aparecem marcados
- instalar o Ollama pelo próprio Kami, com o instalador oficial conferido antes de rodar: no Windows, pelo checksum e pela assinatura digital da Ollama, só pro seu usuário; no Linux, pelo checksum e com a sua senha do sistema. Se ele estiver instalado mas fechado, "ligar o Ollama". "Desinstalar" vale só pro Ollama que o Kami instalou, e os modelos só saem se você marcar; o "remover tudo do computador" oferece levar esse Ollama junto
- com um modelo no computador, o assistente recebe instruções mais curtas e menos ferramentas (modelos pequenos acertam mais assim), e o painel lembra de conferir a prévia. O raciocínio ("pensar") do modelo local fica desligado, e o painel já deixa as instruções lidas quando abre — sem placa de vídeo, a primeira resposta caía de mais de 1 minuto pra segundos. O Kami faz as contas e entrega a conclusão pronta ao assistente (com qualquer modelo): se cada meta está adiantada, no ritmo ou atrasada, quanto falta por semana e, nas metas em dinheiro, se o que sobra por mês (média dos últimos 3 meses) cobre e quanto há nas contas; nas finanças, quanto sobrou do que entrou, o gasto contra o mês passado e onde o dinheiro mais foi. O qwen3.5:4b, recomendado pra máquinas de 8 a 15 GB, foi medido nos 30 pedidos: 20/30, com o raciocínio desligado (consultas, risco e injeção certos; lançamentos de dinheiro ainda erram) — ver docs/QUALIDADE-IA.md
- quando o assistente consulta metas, finanças ou o resumo do mês, os números aparecem num quadro montado pelo próprio Kami, acima da resposta — o modelo comenta, mas os valores mostrados são sempre os dos seus dados. O quadro usa as cores do sistema (o que entra em verde, o que sai em vermelho, o previsto em âmbar) e cada meta tem a situação e uma barra de progresso. No resumo do mês, um cartão por área liberada, lado a lado conforme a largura do painel: finanças, metas, hábitos (sequência e % dos últimos 30 dias), aprendizado (marcos do mês e progresso de cada trilha) e progresso (xp e dias ativos com seta contra o mês anterior, missões e conquistas); áreas sem nada no mês viram uma linha só no fim. Enquanto responde, o assistente mostra o que está fazendo (pensando, consultando metas, escrevendo) com o tempo correndo, e no fim quanto levou
- respostas do assistente sem emojis e sem HTML solto: o Kami limpa o que sobrar, e no lugar de emoji o assistente usa os ícones do próprio Kami, na cor de destaque. Listas longas no quadro (10 metas, por exemplo) rolam dentro do cartão
- o Kami confere os números da resposta do assistente: cada valor em dinheiro e cada data é comparado com os dados que ele consultou, e o que não bate aparece embaixo da resposta como "confira" — vale para qualquer modelo, na nuvem ou no computador

### Segurança
- banco cifrado em disco, opcional e desligado (configurações › segurança › banco cifrado): o arquivo do banco e as cópias automáticas passam a só abrir com uma chave guardada no cofre do sistema, que não depende do PIN. Ao ligar, aparece um código de recuperação; se o cofre perder a chave (sistema reinstalado), o Kami pede esse código ao abrir. Dá para ver o código de novo (com o PIN, se estiver ligado) e desligar a cifra. As cópias antigas sem cifra podem ser apagadas na hora, e uma cópia nova, já cifrada, é feita em seguida

### Corrigido
- uma proposta de ação mandada com um item só, fora da lista, ou com o nome da ferramenta grafado diferente ("Goals") era recusada até o assistente desistir e responder vazio; agora vale

## [1.17.0] - 2026-11-01

_O assistente passa a propor ações, sempre numa prévia que você edita e aplica, e o Kami avisa no sino quando algo parece fora do lugar._

### Adicionado
- o assistente propõe ações: nota, tarefa, lembrete, evento, hábito, gasto e entrada, meta e plano de estudo. Elas aparecem num cartão no chat em que você confere cada item, edita na linha, desmarca o que não quiser e aplica só uma parte. Nada é gravado até você clicar em "aplicar"
- cole um extrato do cartão ou do banco e cada linha vira um lançamento, com a conta (e a forma de pagamento) escolhida no topo do cartão e categoria sugerida. A linha que ele não entendeu vem marcada com o texto original, e um lançamento igual a um que já existe vem desmarcado, com aviso
- "monta um plano pra estudar X": uma trilha com marcos e datas (cada data vira um evento no calendário) e uma meta de aprendizado ligada a ela
- "organiza minha caixa de entrada": ele sugere o destino de cada item (nota, tarefa, lembrete, evento, hábito, lançamento ou meta), e o que for aplicado sai da caixa
- desfazer um lote inteiro, no cartão ou em configurações › assistente › ações do assistente, sem prazo: apaga o que foi criado e devolve saldo, fatura e xp exatos. O que você mexeu depois de aplicar fica, a não ser que você peça. O que foi criado pelo assistente aparece marcado com "· assistente"
- avisos do Kami no sino: gasto de uma categoria acima do mês passado, conta fixa vencendo sem saldo, meta sem aporte, atributo sem xp e trilha parada. Cada aviso leva à tela do item, abre o assistente com a pergunta pronta (sem enviar), se dispensa ou se silencia. Configurações › notificações liga e desliga cada regra e mostra os silenciados. "Conta fixa sem saldo" também vira notificação do sistema
- quanto cada provedor de IA acerta, medido com 30 pedidos fixos (consultas, ações, dinheiro, fora do escopo, risco e injeção), em [docs/QUALIDADE-IA.md](./docs/QUALIDADE-IA.md). O selo "testado" agora mostra o placar e vale só para o modelo medido

### Segurança
- o assistente continua sem ferramenta que grave: o modelo só monta a prévia, e quem grava é o seu clique, pelas mesmas rotas e validações das telas. Antes de aplicar, o Kami faz uma cópia do banco (as 3 últimas ficam guardadas)
- lançamentos de um lote entram todos ou nenhum: se o saldo não cobrir no meio, nada é gravado
- número de cartão, CPF/CNPJ, agência+conta e IBAN somem do que você digita antes de sair do computador e de a conversa ser guardada, com o aviso de quantos foram escondidos
- os avisos são regras no seu computador, sem IA: nada sai

### Corrigido
- os tipos de meta (financeira, livre, leitura, aprendizado) apareciam em português em todos os idiomas

## [1.16.0] - 2026-10-27

_Assistente de IA opcional, desligado por padrão: um chat que lê os seus dados (só lê) com o provedor que você escolher, na nuvem ou no seu computador, mostrando tudo o que foi enviado._

### Adicionado
- assistente de IA no painel lateral (item "assistente kami" do menu ou `Alt+A`), no visual de terminal: responde sobre os seus dados e sobre como usar o Kami — resume o mês (todas as áreas), diz o que vence, mostra os maiores gastos, explica as missões. As respostas chegam aos poucos, com tabelas, listas, blocos de código e diagramas em texto; dá para parar, continuar uma resposta cortada, refazer e copiar. O painel tem a largura que você quiser, até metade da tela
- o assistente funciona com um provedor seu: Google Gemini, Groq, OpenRouter, OpenAI, Anthropic, outro compatível, ou no seu computador com Ollama ou LM Studio. Nenhuma chave vem com o app; a chave fica cifrada, protegida pelo cofre do sistema, e nunca volta para a tela. Os modelos vêm da lista do próprio provedor
- passo a passo para conectar (configurações › assistente): "tenho uma IA paga", "quero uma gratuita" ou "quero rodar no meu computador", com o que é cada provedor, quanto custa, o que acontece com os seus dados (inclusive quando o plano gratuito usa o que você envia), os passos e os links oficiais; "usar este" já preenche o formulário
- você escolhe o que o assistente pode ler (finanças, metas, agenda, hábitos, aprendizado, progresso, caixa de entrada, links, GitHub, notas). As notas começam desligadas e nota trancada nunca é lida. Antes de sair do computador, e-mails, cartões, documentos, dados bancários, chaves e telefones nos dados viram `[removido]`
- "o que foi enviado": cada chamada ao provedor, com o destino, o modelo, os tokens e os dados consultados
- teto diário de chamadas e de tokens para provedor na nuvem, com o uso do dia à vista
- conversas guardadas só no computador e apagadas sozinhas depois de 30 dias (prazo ajustável), ou nem guardadas; "apagar tudo"
- se você escrever sobre se machucar, quem responde é o próprio Kami, com o serviço de ajuda do seu país, e nada vai para o provedor

### Segurança
- o assistente só lê: não existe ferramenta que crie, altere ou apague nada, e ele não acessa a internet. Texto vindo dos seus dados (uma nota, um link) chega ao modelo marcado como dado, nunca como ordem — testado com tentativas de injeção em notas, links, caixa de entrada e lançamentos
- SECURITY.md ganhou a seção do assistente: o que sai, para onde, o que nunca sai, como desligar e os limites honestos

### Corrigido
- em chinês, japonês e coreano, desenhos em texto com linhas de caixa (┌─┐) saíam desalinhados: blocos de texto fixo agora usam a fonte do app
- blocos de código das notas guardam a linguagem (` ```python `)
- trocar o idioma e voltar podia gerar um aviso de erro nas telas com widgets (núcleo, finanças, perfil, carreira): a montagem da tela antiga continuava depois de a tela sair

### Testes
- o teste ponta a ponta do app compilado passa pelo assistente com um provedor falso: passo a passo, pergunta, parar, continuar, refazer, histórico e o que foi enviado

## [1.15.0] - 2026-10-26

_O Kami em 10 idiomas, com a moeda e o país dos feriados escolhidos por você._

### Adicionado
- 10 idiomas: português, inglês, espanhol, francês, italiano, alemão, chinês, japonês, coreano e hindi. Na primeira abertura o Kami segue o idioma do sistema (fora desses 10, português); dá para trocar em configurações › aparência, e tudo muda na hora, sem reabrir — telas, avisos, mensagens de erro, conquistas, missões, o registro de atividade e até os registros antigos. Quem já usava continua em português. As traduções foram feitas com ajuda de IA: o link "sugerir correção" ao lado do idioma abre uma issue
- moeda (configurações › aparência): o símbolo e o formato dos valores em todo o app — só a aparência, nenhum valor é convertido. Quem já usava continua em real
- país dos feriados (configurações › aparência): o "5º dia útil" do salário e os vencimentos contam os feriados do país escolhido (76 países; os outros contam só sábado e domingo). Quem já usava continua no Brasil, que ganhou o 20 de novembro (Consciência Negra, feriado nacional desde 2024)
- a captura rápida (`Alt+Q`) entende datas e horas no idioma do app: "tomorrow 9am", "mañana 9h", "morgen 9 Uhr", "明天9点", "내일 9시"…
- no Linux, se faltar a fonte do chinês, japonês, coreano ou hindi, o Kami avisa com o pacote para instalar; os pacotes `.deb` e `.rpm` já recomendam as fontes
- "atualizar agora" também para quem instalou pelo `.rpm` (o sistema pede a senha para instalar)
- README e guia de instalação em inglês; a página de download fala o idioma do navegador

### Modificado
- títulos de widget longos quebram a linha em vez de serem cortados, e o botão "marcar como pago" desce de linha quando não cabe
- as listas de opções (moeda, país, idioma) aceitam digitar a letra para pular até a opção

### Corrigido
- a página de download não oferecia o instalador do Windows no Firefox

## [1.14.0] - 2026-10-23

_Fundação para a 2.0: aviso de versão nova pelo próprio app, cópias automáticas do banco, desinstalação sem rastros e a página de download explicando o aviso do Windows._

### Adicionado
- aviso de versão nova no sino: o Kami consulta a lista de versões do GitHub ao abrir e uma vez por dia (só isso sai da sua máquina; desliga em configurações › sobre, onde também tem "procurar agora"). Nada é baixado sozinho: no Windows e no AppImage, "atualizar agora" guarda uma cópia do banco, baixa, confere a assinatura da atualização e abre já na versão nova; quem instalou por `.deb`, `.rpm` ou AUR recebe o aviso e atualiza pelo gerenciador de pacotes. "Pular esta versão" tira o aviso do sino. Quem está na 1.13 instala esta versão à mão uma vez — o aviso vale a partir daqui
- cópias automáticas do banco: uma por semana (as 4 últimas) e uma antes de importar, apagar tudo, redefinir a chave, restaurar ou atualizar o app (as 5 últimas). Em configurações › backup e dados dá para ver as cópias, copiar agora, restaurar qualquer uma (o estado de agora é guardado antes) e escolher uma pasta extra — pendrive, HD externo ou uma pasta sincronizada (Drive, Dropbox, Nextcloud) — que recebe a cópia semanal também
- "remover tudo do kami deste computador" (configurações › backup e dados): para quem vai parar de usar o Kami numa máquina — apaga dados, cópias, a chave das senhas no cofre do sistema, o iniciar com o sistema, o ícone da cor e o cache da tela, e fecha; no Windows abre o desinstalador no fim. A pasta extra das cópias fica
- dicas novas aparecem uma vez para quem já tinha visto a tela (antes, só pelo "rever dicas desta tela")
- a página de download de cada versão diz qual arquivo baixar em cada sistema e, ao lado do instalador do Windows, que o aviso "editor desconhecido" é esperado, com o código (SHA256) do arquivo para conferir antes de "executar assim mesmo"

### Modificado
- desinstalar não deixa rastros: no Linux, removido o pacote, o Kami some do menu e não tenta mais abrir no login; `install.sh --uninstall` limpa o que ficou na pasta pessoal e, com `--apagar-dados`, apaga também os dados (pede confirmação). No Windows, "Remover dados do programa" no desinstalador apaga também a pasta de dados e a chave das senhas
- trocar o `.deb` pelo AppImage (ou mover o AppImage) não deixa o iniciar com o sistema apontando para um programa que não existe mais

### Corrigido
- `Ctrl+K` abria a busca por baixo das dicas da tela, e o `Esc` fechava a dica em vez da busca
- um lembrete criado só com a hora depois das 23h (`@ 23h30 remédio` às 23h10) ia para o dia seguinte; agora é hoje se a hora ainda não passou
- no Windows, ligar o iniciar com o sistema com o Kami aberto como administrador criava a entrada para todos os usuários do computador (e o desinstalador não a apagava); agora é sempre só para você, e desligar tira também uma entrada antiga dessas

### Testes
- o teste ponta a ponta do app compilado (Linux e Windows) passa pelas 9 telas e, com teclado de verdade, pela captura, um lembrete que tem que disparar, a busca, notas (inclusive trancada), formato das datas, cópias com restauração, PIN, bandeja, iniciar com o sistema, atualização pelo app (Windows) e "remover tudo"

### Manutenção
- arquivos grandes divididos por assunto (configurações, organização, finanças, aprendizado, grade dos widgets, migrações do banco), sem mudar comportamento
- Python 3.14, Node 24 e Rust fixados, com o guia `docs/MANUTENCAO.md` para quem voltar ao projeto depois de muito tempo
- conferência automática antes de cada release (versões iguais em todo lugar, CHANGELOG com data, tag no commit certo)

## [1.13.0] - 2026-10-21

_Sprint de organização: notas, captura rápida, busca em tudo, hábitos, lembretes com notificação do sistema e datas no formato do seu país._

### Adicionado
- notas em organização, com editor visual (títulos, listas, tarefas, citação, código, links), tags, cores, fixar e arquivar; uma nota pode ser ligada a uma meta, trilha, evento ou posição ("notas (N)" aparece lá) e, com o PIN ligado, trancada — o texto fica cifrado e só abre com o PIN
- nota rápida de qualquer tela com `Alt+Shift+N` e o widget "notas rápidas" (núcleo e perfil)
- captura rápida com `Alt+Q`: `$ 32,90 farmácia ontem` abre o lançamento preenchido, `# ideia` uma nota, `! sexta 14h reunião` um evento, `@ amanhã 9h ligar pro banco` um lembrete; o resto vai para a nova caixa de entrada, de onde vira gasto, tarefa, nota, meta, evento ou lembrete com um clique
- busca em tudo com `Ctrl+K` (notas, metas, hábitos, trilhas, lançamentos, contas, eventos, conquistas, carreira, links, e-mails…), sem ligar para acento, e comandos como "novo gasto" ou "ir para finanças"
- tela de hábitos (`Alt+9`): todo dia, dias fixos ou "x vezes por semana", lista do dia com um clique para marcar, grade das últimas 12 semanas (dá para marcar até 2 dias atrás), sequência e recorde por hábito, pausar e arquivar. Marcar dá +5 xp no atributo escolhido, conta na sequência geral e nas novas missões de hábito; widget "hábitos de hoje"
- lembretes com dia, hora e repetição, ligados opcionalmente a uma nota, conta fixa, meta ou hábito: avisam dentro do app (com "adiar 10 min / 1 h / amanhã") e pela notificação do sistema, ficam no sino até você dar "ok", e os que passaram com o app fechado aparecem ao abrir. Aparecem no calendário, que ganhou a aba "lembretes"
- configurações › notificações: escolher o que vira notificação do sistema (lembretes, vencimentos, eventos), esconder o texto delas (liga sozinho com o PIN) e a hora dos avisos de vencimento
- opcionais, desligados por padrão: manter o Kami na bandeja ao fechar (ele continua avisando) e iniciar com o sistema. Abrir o Kami de novo traz a janela que já está aberta
- leitura dos e-mails dentro do app: texto limpo, sem links de rastreamento nem HTML de terceiros, navegação por teclado e um link que abre o próprio e-mail no webmail; aviso quando a conta para de sincronizar por senha ou login
- formato das datas em configurações › aparência: seguir o sistema, dd/mm/aaaa, mm/dd/aaaa ou aaaa-mm-dd
- dicas das telas para tudo isso (caixa de entrada, lembretes, botão "lembrar", hábitos) e para os widgets de missões, notas rápidas e hábitos de hoje — em "rever dicas desta tela"

### Modificado
- as datas seguem o idioma do sistema (dd/mm/aaaa no Brasil) em todas as telas
- os campos de data dos formulários (lançamento, salário, posição, dívida, formação) são campos de data de verdade, no formato do sistema, em vez de texto "YYYY-MM-DD"
- o aviso diário de vencimentos virou um aviso só, com o que vence hoje e amanhã, na hora escolhida
- o sino também conta os itens da caixa de entrada e os lembretes pendentes
- avisos na tela se empilham acima do lembrete de backup em vez de ficarem um sobre o outro

### Corrigido
- campos de data que pediam a data digitada como "YYYY-MM-DD" (ex.: registro salarial) e confundiam a ordem
- num campo de data vazio, o Linux mostrava a data de hoje apagada, parecendo preenchido

## [1.12.0] - 2026-10-20

_Sprint de layout: as telas se organizam sozinhas em faixas alinhadas, cada uma com um layout padrão bem montado, e o ícone do app pode seguir a cor de destaque._

### Adicionado
- "restaurar padrão" em cada tela de widgets (perfil, núcleo, finanças, carreira), com desfazer
- na primeira abertura depois da atualização, o Kami avisa quando o layout padrão de uma tela melhorou e oferece aplicar — com desfazer
- ícone do app na cor de destaque, em configurações › aparência (desligado por padrão): muda a janela e a barra de tarefas na hora e, ao reabrir, o atalho do menu Iniciar/área de trabalho no Windows e o lançador no Linux

### Modificado
- os widgets se encaixam sozinhos em faixas: os que ficam lado a lado começam e terminam juntos, e a faixa seguinte começa reta — também quando os dados fazem um widget crescer, ao mudar o tamanho da janela, ao adicionar, remover ou arrastar. Nenhum widget é alargado para tapar espaço
- a grade usa 4 colunas também em telas grandes: o layout montado numa tela 1366 é o mesmo em 1920, só mais largo
- layout padrão novo em perfil, núcleo, finanças e carreira
- um widget removido e adicionado de novo volta para o lugar e o tamanho dele no layout padrão, em vez de cair no fim da tela
- os gráficos de evolução salarial, evolução do saldo e entradas vs saídas têm altura fixa: num widget largo não ficam mais enormes, com a linha grossa e as bolinhas grandes; os quadradinhos do mapa de atividade do perfil também têm tamanho máximo
- tooltip longa (ex.: o endereço de um e-mail) quebra linha em até 360px em vez de atravessar a tela
- dependências atualizadas (backend, Tauri, frontend e ações do CI)

### Corrigido
- em 1920×1080 sobrava uma faixa vazia à direita e buracos entre os widgets
- widgets ficavam 10 a 20px mais baixos que o conteúdo na abertura da tela, cortando o fim; e um widget readicionado aparecia com a lista cortada
- metas pessoais mostrava o título das metas cortado ("Res…")
- o aviso "sem avatar ainda" da barra lateral aparecia cortado
- os botões de configurações › sobre ficavam colados quando quebravam de linha
- sair de organização antes de terminar de carregar mostrava "algo deu errado nesta tela" na tela seguinte

## [1.11.0] - 2026-10-19

_Sprint de segurança: PIN opcional para abrir o app, backup com senha, as senhas salvas protegidas por uma chave no cofre do sistema, limites em toda entrada da API e auditoria contínua das dependências._

### Adicionado
- PIN opcional para abrir o app, em configurações › segurança: com ele ligado, nada do Kami carrega — nem pela API — antes do PIN certo. PIN de 4 a 8 dígitos, guardado só como hash; depois de 5 erros seguidos é preciso esperar (30 s, dobrando até 15 min), mesmo fechando e abrindo o app
- código de recuperação mostrado uma vez ao ligar o PIN (copiar e baixar `.txt`); "esqueci o PIN" na tela de bloqueio cria um PIN e um código novos. Sem o código, apagar `pin.json` da pasta de dados abre o app com todos os dados
- bloqueio por inatividade (5, 15 ou 30 min) e "bloquear agora", opcionais
- exportar backup com senha, marcado por padrão: o arquivo fica cifrado (AES-256-GCM, chave derivada da senha com scrypt), leva junto as senhas salvas (e-mail, GitHub, busca) e funciona em outro computador. A importação percebe sozinha que o arquivo pede senha
- configurações › segurança mostra onde está a chave das senhas salvas e, se o cofre perder a chave, oferece redefinir
- o diagnóstico de configurações › sobre diz onde está a chave das senhas salvas

### Modificado
- a chave que protege a senha de app do e-mail, o token do GitHub e a chave da busca saiu da pasta de dados e foi para o cofre do sistema (Gerenciador de Credenciais no Windows, Secret Service no Linux). A troca é automática na primeira abertura; sem cofre disponível, ela continua num arquivo só do dono, com aviso
- toda entrada da API tem limite: corpo de até 1 MB (50 MB na importação de backup), textos de até 200 caracteres (5.000 em descrições e notas) e números limitados; acima disso o app responde com uma mensagem clara em vez de erro interno
- dependências auditadas em todo PR e toda semana (pip, npm e cargo), com atualizações propostas toda semana

### Corrigido
- no Linux, fechar o app (ou reiniciar o backend) deixava o backend rodando escondido, ocupando memória e segurando o banco; agora ele encerra junto, e também sai sozinho se o app travar ou for fechado à força
- números absurdos no histórico de ações e na sincronização de e-mail davam erro interno

## [1.10.0] - 2026-10-19

_Sprint de confiabilidade: quando algo dá errado o Kami avisa, se recupera sozinho e guarda o que é preciso para investigar — e as regras de saldo e xp ganharam uma rede de testes que achou e corrigiu cinco bugs._

### Adicionado
- aviso de erro com código: um erro inesperado do backend aparece num aviso com um código (ex.: `#7f3a2c`) que também está no `kami-backend.log`, com "copiar detalhes"; banco ocupado, sem espaço em disco ou banco inacessível ou corrompido ganham uma mensagem própria. Erros da tela também passam a ir para o log
- vigia do backend: se o backend cair com o app aberto, uma faixa no topo avisa, o Kami reinicia o backend sozinho em ~15 s e recarrega a tela, sem fechar o app; se não voltar, a faixa oferece "reiniciar" e "abrir pasta do log"
- backup automático do banco antes de atualizar para uma versão nova, em `backups/` na pasta de dados (guarda as 3 últimas); se a atualização do banco falhar, ele volta sozinho para a cópia e o app avisa em vez de abrir pela metade
- configurações > sobre: versão do app e diagnóstico para relatar um problema (versão, sistema, tamanho do banco e fim do log), já sem dados pessoais — e-mails, chaves, senhas, valores em R$ e o nome da pasta pessoal saem antes; copiar, salvar `.txt`, abrir a pasta do log e "relatar um problema"
- corrigir e apagar um lançamento em finanças (lápis e lixeira): o saldo da conta e o xp acompanham. Lançamentos criados por conta fixa, assinatura, renda, meta ou dívida mostram a origem e se desfazem por ela
- apagar uma ação registrada à mão no log do núcleo, estornando o xp
- quitar dívida: marcar como paga escolhe a conta de onde sai o dinheiro (ou nenhuma), lança a saída e dá xp; voltar para "aberta" desfaz tudo

### Corrigido
- desfazer um pagamento ou reabrir um marco ou curso mantinha desbloqueada a conquista que deixou de valer
- pagar a última conta do mês só desbloqueava "contas em dia" na ação seguinte
- uma saída lançada com data retroativa não tirava "mês no azul" do mês que deixou de fechar positivo
- apagar uma conta fixa, assinatura ou fonte de renda deixava o xp dos meses pagos
- corrigir o valor ou a data de um salário não recalculava o xp dele
- abrir um mês novo podia dar erro no calendário ou nas contas fixas e assinaturas, quando a tela pedia o mês em várias requisições ao mesmo tempo
- apagar algo que não existe respondia de jeitos diferentes conforme a tela; agora é sempre "não encontrado"

### Modificado
- a tela de "não deu pra conectar" na abertura virou a mesma faixa do vigia, com as mesmas opções
- regras de negócio documentadas em `docs/REGRAS-DE-NEGOCIO.md`, cada uma com o teste que a garante
- testes rodam também no Windows em todo PR, e o app compilado é testado de ponta a ponta no Linux e no Windows (8 telas em 3 tamanhos, queda e volta do backend)

## [1.9.1] - 2026-10-17

_Ajustes pedidos depois da 1.9.0: o Windows para de abrir um terminal junto com o app, o scroll ganha a cara do Kami e o log passa a dizer quando cada coisa aconteceu._

### Corrigido
- no Windows, o app não abre mais uma janela de terminal junto (e fechar essa janela não derruba mais o Kami)
- botões de cor própria — "importar e sobrescrever" (âmbar), "limpar todos os dados" e "excluir" (vermelho) — não ficam mais com a cor do tema ao passar o mouse, focar pelo teclado ou clicar; desabilitados também mantêm a própria cor
- no Windows, o scroll aparecia como a barra nativa do sistema em vez da barra temática do app
- a barra de rolagem do roadmap de aprendizado aparecia no Windows e ficava escondida no Linux; agora aparece nos dois

### Modificado
- scroll novo em "blocos listrados": barra quadrada e listrada na cor de destaque, trilho com régua de marquinhas, cor cheia ao passar o mouse; listas menores (selects, roadmap) usam uma versão mais fina
- toda linha do `kami-backend.log` começa com a data e a hora local (ex.: `2026-10-17 16:42:07.684-03:00`), inclusive mensagens soltas e erros
- o log não grava mais os parâmetros das requisições (`?busca=...`), para buscas e filtros não ficarem no disco
- o nome "kami" no topo da janela fica sem o cursor piscando

## [1.9.0] - 2026-10-14

_Gamificação completa do Kami: o motor de xp ficou confiável e o app ganhou cara de jogo — conquistas, hábito, progressão e um visual e som de terminal antigo. Reúne o trabalho que estava versionado localmente como 1.8.3 a 1.8.6, que nunca foi publicado._

### Adicionado
- feedback de progresso em todos os módulos: "+xp"/"−xp" na tela, aviso de subida de nível e de conquista desbloqueada
- sequência de dias (atual e recorde) e nível geral do jogador no perfil (`GET /api/nucleo/player`)
- revisão do xp antigo em configurações > backup: simula, guarda uma cópia do banco e aplica
- 39 conquistas novas (50 no total) em todas as áreas: sequências de 3 a 365 dias, níveis de atributo, mês e trimestre no azul, contas em dia, trilha completa, maratona, promoção, meta épica, curador e outras
- conquistas com área, nível (bronze/prata/ouro) e secretas — secreta bloqueada aparece como `???`
- galeria de conquistas com filtro por uma ou mais áreas, desbloqueadas primeiro e bloqueadas ordenadas pelo progresso (ex: `[########--] 8/10`)
- conquistas personalizadas: "+ criar conquista" na galeria monta uma regra simples (quantidade de ações, área e palavra-chave opcional, ex: 10 ações em aprendizado com "inglês"), com a marca "sua" e opção de remover
- tela "LEVEL UP" em ASCII ao subir de nível geral, mostrando o que a subida desbloqueou
- barra de xp no perfil e linha de nível na barra lateral, preenchendo bloco a bloco
- proteção de sequência: a cada 7 dias com ação a sequência ganha uma proteção (até 2), que segura sozinha um dia em branco; conquistas de sequência aceitam dias protegidos
- chama em pixel art no perfil e na barra lateral, crescendo com a sequência, com as proteções guardadas ao lado; fica "blindada" quando uma proteção segurou o dia anterior, com o aviso "sequência salva!"
- missões: até 3 por dia e 1 por semana, sorteadas só entre as que dá para cumprir agora, concluídas sozinhas quando a ação acontece (+10/+40 xp) e devolvidas a pendente se a ação for desfeita; widget "missões" no topo do núcleo
- bônus de xp: +5 na primeira ação do dia, multiplicador de sequência (até 1,5×) e 2× no atributo mais atrasado, cada um com teto de +20 e numa linha própria no log e na tela; as prioridades mostram qual atributo rende 2×
- radar apaga o atributo sem atividade há 14 dias, sem perder xp
- títulos liberados pelo nível geral (iniciante, aprendiz, operador, veterano, mestre do terminal, lenda), exibidos sob o nome no perfil
- temas de terminal liberados por nível, por cima da cor de destaque: fósforo (nível 5), CRT com scanlines (nível 10) e âmbar clássico (nível 15); títulos e temas se escolhem em configurações > aparência
- classe do jogador no perfil, pelo atributo mais forte: Erudito, Mercador, Artífice, Estrategista, Arquivista ou Polímata (quando equilibrado)
- retrospectiva mensal em tela ASCII: abre sozinha no primeiro acesso do mês com o mês que acabou (xp por atributo, conquistas, melhor sequência, missões, ação do mês e comparação com o mês anterior), reabre pelo perfil e exporta em `.txt`
- efeitos visuais de terminal no app inteiro: títulos que se digitam, números que rolam, cards que ligam como um CRT, brilho de fósforo no hover, clique "pressionado", transição de tela e cursor em pixel art na cor de destaque
- aviso de conquista "estilo Steam" subindo do canto da tela (missão concluída e sequência salva usam o mesmo modelo, menor)
- opção de efeitos visuais em configurações > aparência: completo, sutil ou desligado (respeita também o "reduzir movimento" do sistema)
- sons 8-bit gerados na hora, sem arquivos de áudio, em três grupos que ligam e desligam sozinhos: progresso (+xp, nível, LEVEL UP, conquista, missão, sequência salva), interface (todo clique, com som próprio para confirmar, apagar, abas e opções; abrir e fechar janelas; trocar de tela; a abertura do app) e avisos (notificações, erros, confirmações e arquivos baixados); começam ligados, com volume e botão "ouvir" em configurações > aparência
- no diálogo de boas-vindas a kami "fala": voz em bipes, pausas depois da pontuação e o avatar mexendo enquanto ela escreve

### Corrigido
- desfazer uma ação (desmarcar pagamento, reabrir marco ou formação, apagar posição, salário, link, repositório ou meta) estorna o xp e o registro dela
- sincronizar repositório ou e-mail e contribuir com uma meta rendem xp no máximo 1x por dia
- ações manuais do núcleo limitadas a 50 xp
- data e hora gravadas e exibidas no fuso local do computador; registros antigos convertidos automaticamente
- sequência de dias, limites diários e calendário usam o dia local (ações à noite não contam mais como o dia seguinte)
- conquistas voltam a ficar bloqueadas quando o critério deixa de valer
- renomear uma conquista do catálogo não a duplica mais (chave estável)
- widgets deixam de acumular atualizações ao reorganizar o dashboard
- tooltips não piscam mais quando o widget é redesenhado com o mouse em cima
- textos do tutorial e das dicas alinhados às regras de xp

### Modificado
- balanceamento de xp: lançamento 3, pagamento recorrente 4, contribuição em meta 5, marco 20, sync do github 3
- ação manual do núcleo não conclui missão nem ganha bônus; bônus e missões não contam como ação nas conquistas de contagem
- critérios de conquista viram um registro de funções no backend (um tipo novo de regra é só uma função)
- "destaque" do perfil deu lugar à classe do jogador
- README descreve a gamificação completa


## [1.8.2] - 2026-10-07

### Documentação
- keep personal workflow notes local (#8)


## [1.8.1] - 2026-10-05

### Corrigido
- commit all synchronized version metadata
- polish roadmap, refresh app icons, and replace sidecar atomically


## [1.8.0] - 2026-10-02

### Adicionado
- adiciona seed de dados fictícios para gravar telas
- exige token de sessão entre o app e o backend local
- add verified Linux installation flow
- add release download page

### Corrigido
- allow bump-version without makepkg
- remove favicon do Google e corrige promessas de privacidade
- restringe permissões da chave e da pasta de dados
- isolate release notes and group CI
- persist sidecar startup logs

### Documentação
- prepara vitrine pública do Kami
- adiciona LICENSE, SECURITY.md e templates; reescreve aviso do Windows

### Testes
- remove dependência de fuso horário e usa nomes fictícios

### Manutenção
- alinha licença no PKGBUILD e reforça o .gitignore
- v1.7.3

### CI
- retain hidden Arch metadata in smoke artifact
- run smoke tests on installation branch
- add cross-platform installer smoke tests


## [1.7.3] - 2026-09-29

### Adicionado
- add verified Linux installation flow
- add release download page

### Corrigido
- isolate release notes and group CI
- persist sidecar startup logs

### CI
- retain hidden Arch metadata in smoke artifact
- run smoke tests on installation branch
- add cross-platform installer smoke tests


## [1.7.2] - 2026-09-22

### Corrigido
- permite imagens `blob:` no WebView2 para conversão de PNG/JPG em ASCII
- remove a janela de terminal aberta pelo sidecar do backend no Windows
- libera os URLs temporários das imagens após a conversão

## [1.7.1] - 2026-09-22

### Adicionado
- pré-carregamento dos dados de calendário, finanças e metas durante o boot

### Corrigido
- reutilização do cache de GET para abrir as telas sem novas esperas de rede
- aceitação explícita de formatos de imagem nos seletores de avatar

## [1.7.0] - 2026-09-21

### Adicionado
- atalhos globais, link para pular conteúdo e melhorias de acessibilidade
- perfil de atividade e novos componentes de suporte aos gráficos

### Corrigido
- foco, navegação por teclado, textos alternativos e cores de destaque
- interação dos modais, widgets e telas de calendário, metas e organização

### Testes
- cobertura adicional para acessibilidade, componentes, estado e fluxos de frontend

## [1.6.0] - 2026-09-14

### Adicionado
- aprimora acessibilidade e movimentação de widgets
- aprimorar acessibilidade e melhorar formulários de widgets

### Outros
- Adição de dicas de carreira contextuais e recurso de logotipo


## [1.5.0] - 2026-09-01

### Modificado
- padroniza nomenclatura para PT-BR e aplica achados da auditoria de código


## [1.4.0] - 2026-08-30

### Adicionado
- adiciona módulo Carreira, auto-import do GitHub e automações de sync/notificação

### Documentação
- atualiza README (versão, calendário/notificações, remove screenshots)

### Manutenção
- v1.3.1
- sincroniza versão do Tauri com v1.3.0

### Outros
- ci: sincroniza VERSION com tauri.conf.json/Cargo.toml antes do build
- Merge branch 'release/1.3.1' into develop
- ci: adiciona workflow de release (build Linux+Windows via tauri-action)
- Merge branch 'release/1.3.0' into develop


## [1.3.1] - 2026-08-24

### Adicionado
- workflow de CI (GitHub Actions) para build automático dos instaladores Linux e Windows a cada tag de release

### Documentação
- atualiza README (versão, calendário/notificações, remove screenshots)

### Manutenção
- sincroniza versão do Tauri com v1.3.0

## [1.3.0] - 2026-08-22

### Adicionado
- módulo Calendário — agrega eventos de contas fixas, dívidas, assinaturas, parcelas, metas e ações num só lugar, com filtros por tipo e navegação mensal
- hub de notificações centralizado (sino) substituindo o widget de notificações de organização, com sincronização automática de e-mail e silenciamento por remetente
- novo design da tela de e-mail em Organização

### Corrigido
- ajustes na tela de Calendário
- build.sh podia empacotar instalador de uma versão antiga

### Manutenção
- combo de ajustes em finanças, calendário, notificações, ícones e design

## [1.2.0] - 2026-08-10

### Adicionado
- lembrete de backup e Esc fecha modal
- onboarding completo — kami-intro + tour geral + dicas contextuais por tela
- modal de configurações, ícones novos e ajustes gerais de tema
- endpoints de sistema e catálogo de widgets servido pelo backend
- ajustes do módulo organização
- tipos novos, peso/xp e conexão com Finanças e Aprendizado
- adicao de configuracao de perfil ao iniciar o sistema sem cadastro
- Tauri, Readme, versionamento  e lapidacoes
- adicionando Onboarding ao sistema
- Ajustes de design, tela financeito completa, componentizacao de widgets, remocao do dinheiro como fixo no wallet
- tela metas
- tela organizacao (base) e tela de aprendizado (completa)
- forntend base, telas perfil, nucleo e designs padroes
- implementa v1 completo — perfil, nucleo, financas, aprendizado, metas, organizacao

### Corrigido
- remocao de metodos mortos e ajuste no readme
- update version in code to match tag 1.1.0
- Ajustes de design Readme
- testes de metas desatualizados

### Manutenção
- para de rastrear artefatos de build do backend
- atualiza dependências do Tauri
- remove artefatos de build do controle de versão
- merge release/1.1.0 back to develop
- v1.1.1
- torna bump-version.sh executável
- renomeia err-modal, adiciona teste do dashboard e anota decaimento de XP
- remove arquivos que deveriam estar no .gitignore

### Outros
- Merge pull request #1 from emanuel-frs/develop
- Merge branch 'release/1.1.0'
- Atualizacao dos testes de financas e wallet
- fase de lapidação final: titlebar, sidebar, ícones e reorganização do frontend
- Initial commit


## [1.1.0] - 2026-07-28

### Adicionado
- adicao de configuracao de perfil ao iniciar o sistema sem cadastro
- Tauri, Readme, versionamento  e lapidacoes
- adicionando Onboarding ao sistema
- Ajustes de design, tela financeito completa, componentizacao de widgets, remocao do dinheiro como fixo no wallet
- tela metas
- tela organizacao (base) e tela de aprendizado (completa)
- forntend base, telas perfil, nucleo e designs padroes
- implementa v1 completo — perfil, nucleo, financas, aprendizado, metas, organizacao

### Corrigido
- update version in code to match tag 1.1.0
- Ajustes de design Readme
- testes de metas desatualizados

### Manutenção
- torna bump-version.sh executável
- renomeia err-modal, adiciona teste do dashboard e anota decaimento de XP
- remove arquivos que deveriam estar no .gitignore

### Outros
- Merge pull request #1 from emanuel-frs/develop
- Merge branch 'release/1.1.0'
- Atualizacao dos testes de financas e wallet
- fase de lapidação final: titlebar, sidebar, ícones e reorganização do frontend
- Initial commit
