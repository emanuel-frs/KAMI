# LOJA-01: monta o pacote MSIX ("Kami Desktop", Microsoft Store) a partir
# do app já compilado (`cargo tauri build`/`--no-bundle` deixa kami.exe e
# kami-backend.exe em src-tauri/target/release).
#
#   pwsh scripts/gerar_msix.ps1 -App <pasta com kami.exe e kami-backend.exe> -Saida <arquivo.msix> [-Versao 2.2.0] [-AssinarParaTeste]
#
# A versão sai do VERSION quando não é passada. A Store exige 4 partes com
# a última 0: 2.2.0 vira 2.2.0.0. Pré-release (2.2.0-rc.1) não vai pra
# Store: o script recusa.
#
# O pacote sai SEM assinatura — é o que se envia à Store, que assina com o
# certificado dela. -AssinarParaTeste (só CI/teste, pede administrador):
# deixa também <Saida>-sem-assinatura.msix, cria um certificado
# DESCARTÁVEL com o sujeito igual ao Publisher do manifesto (o Windows
# recusa se não for), confia nele nesta máquina e assina o <Saida>.
param(
  [Parameter(Mandatory = $true)][string]$App,
  [Parameter(Mandatory = $true)][string]$Saida,
  [string]$Versao,
  [switch]$AssinarParaTeste
)
$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $PSScriptRoot

if (-not $Versao) { $Versao = (Get-Content (Join-Path $raiz "VERSION") -Raw).Trim() }
if ($Versao -notmatch '^\d+\.\d+\.\d+$') {
  throw "Versão '$Versao' não serve pra Store (só X.Y.Z, sem pré-release)."
}
$versao4 = "$Versao.0"

foreach ($exe in "kami.exe", "kami-backend.exe") {
  if (-not (Test-Path (Join-Path $App $exe))) { throw "$exe não está em $App." }
}

# makeappx vem com o SDK do Windows (presente nos runners do GitHub)
$makeappx = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\makeappx.exe" -ErrorAction SilentlyContinue |
  Sort-Object { [version]$_.Directory.Parent.Name } -Descending | Select-Object -First 1
if (-not $makeappx) { throw "makeappx.exe não encontrado (instale o SDK do Windows)." }

$layout = Join-Path ([System.IO.Path]::GetTempPath()) ("kami-msix-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path (Join-Path $layout "Assets") -Force | Out-Null
try {
  Copy-Item (Join-Path $App "kami.exe"), (Join-Path $App "kami-backend.exe") $layout
  foreach ($logo in "StoreLogo.png", "Square150x150Logo.png", "Square44x44Logo.png") {
    Copy-Item (Join-Path $raiz "src-tauri\icons\$logo") (Join-Path $layout "Assets")
  }
  $manifesto = (Get-Content (Join-Path $raiz "packaging\msix\AppxManifest.xml") -Raw -Encoding UTF8).Replace("@VERSAO@", $versao4)
  [System.IO.File]::WriteAllText((Join-Path $layout "AppxManifest.xml"), $manifesto, (New-Object System.Text.UTF8Encoding $false))

  $pastaSaida = Split-Path -Parent ([System.IO.Path]::GetFullPath($Saida))
  New-Item -ItemType Directory -Path $pastaSaida -Force | Out-Null
  & $makeappx.FullName pack /o /h SHA256 /d $layout /p $Saida
  if ($LASTEXITCODE -ne 0) { throw "makeappx falhou ($LASTEXITCODE)." }
  Write-Host "Pacote gerado: $Saida ($versao4)"
}
finally {
  Remove-Item $layout -Recurse -Force -ErrorAction SilentlyContinue
}

if ($AssinarParaTeste) {
  Copy-Item $Saida ($Saida -replace '\.msix$', '-sem-assinatura.msix')
  $publisher = ([xml](Get-Content (Join-Path $raiz "packaging\msix\AppxManifest.xml") -Raw)).Package.Identity.Publisher
  $cert = New-SelfSignedCertificate -Type Custom -Subject $publisher -KeyUsage DigitalSignature `
    -FriendlyName "Kami CI (descartável)" -CertStoreLocation "Cert:\CurrentUser\My" `
    -TextExtension @("2.5.29.37={text}1.3.6.1.5.5.7.3.3", "2.5.29.19={text}")
  $cer = Join-Path ([System.IO.Path]::GetTempPath()) "kami-teste.cer"
  Export-Certificate -Cert $cert -FilePath $cer | Out-Null
  Import-Certificate -FilePath $cer -CertStoreLocation "Cert:\LocalMachine\TrustedPeople" | Out-Null
  $signtool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" |
    Sort-Object { [version]$_.Directory.Parent.Name } -Descending | Select-Object -First 1
  & $signtool.FullName sign /fd SHA256 /sha1 $cert.Thumbprint /s My $Saida
  if ($LASTEXITCODE -ne 0) { throw "signtool falhou ($LASTEXITCODE)." }
  Write-Host "Assinado com certificado descartável: $Saida"
}
