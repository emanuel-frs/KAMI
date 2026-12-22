# Roadmap de instalação e distribuição

Situação da instalação e da distribuição do Kami. A lista geral de
problemas conhecidos está no [README](../README.md#limites-conhecidos).

## Já feito

- **Atualização pelo próprio app:** updater do Tauri com chave própria;
  instala sozinho no Windows, no AppImage e no `.rpm`; `.deb` e Arch
  recebem o aviso.
- **Segredos no cofre do sistema:** a chave que cifra senhas de app e
  tokens fica no Gerenciador de Credenciais (Windows) ou no Secret Service
  (Linux), com `.secret_key` só quando não há cofre.
- **Linux por um comando:** `scripts/install.sh` detecta a distribuição,
  confere o SHA-256 e instala o `.deb`, o `.rpm`, o pacote do Arch ou o
  AppImage (ver [INSTALACAO.md](./INSTALACAO.md)).
- **Repositório próprio do dnf e do apt (2.3.0):** o comando curto
  `curl -fsSL https://emanuel-frs.github.io/KAMI/install.sh | sh` adiciona
  o repositório do Kami no Fedora, Debian e Ubuntu (pacotes e índices
  assinados com a chave GPG do Kami) e as atualizações chegam junto com as
  do sistema.
- **PKGBUILD pronto pro AUR:** a receita publicada na Release tem versão e
  SHA-256 do `.deb` fixos (`scripts/gerar_pkgbuild.sh`).

## Em andamento

- **Microsoft Store (MSIX):** a Store assina o pacote, sem certificado
  pago; quem instala por ela não vê o aviso de editor desconhecido. O
  instalador `.exe` continua sem assinatura.
- **Publicação no AUR** (`kami-bin`), automática a cada versão estável.

## Avaliado e descartado

- **COPR:** só aceita software com licença da lista do Fedora; a licença
  do Kami (source-available) não está nela.
- **Assinatura do `.exe`:** SignPath Foundation exige licença OSI;
  certificados comerciais e Azure Artifact Signing são pagos ou não
  atendem pessoa física no Brasil.

## Depois

- **Repositório apt/dnf próprio** (assinado com GPG, no GitHub Pages):
  só se fizer falta — hoje o `.rpm` já se atualiza pelo app.
- **PyInstaller onefile → onedir:** pode reduzir falsos positivos de
  antivírus e acelerar a inicialização; o `externalBin` do Tauri espera um
  único executável.
- **macOS:** fora do escopo; requer builds, testes e distribuição próprios.
- **Ícones dos links:** baixar o ícone uma vez, ao salvar o link, e
  guardá-lo localmente (hoje o app mostra a inicial do domínio).
