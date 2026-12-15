# LOJA-01: o Kami instalado como pacote MSIX, num Windows de verdade (CI).
#
#   pwsh tests/e2e/msix-pacote.ps1 -Fase instalar   -Pacote kami.msix -Saida <pasta>
#   pwsh tests/e2e/msix-pacote.ps1 -Fase sondar     -Saida <pasta>
#   pwsh tests/e2e/msix-pacote.ps1 -Fase desinstalar -Saida <pasta>
#
# Responde, na prática, o que a documentação da Microsoft não deixa claro:
#   - o app abre pelo pacote e o backend (sidecar) sobe e responde?
#   - o kami.exe e o kami-backend.exe rodam DENTRO do pacote (com a
#     identidade dele) ou fora?
#   - na pasta de sempre (%APPDATA%\kami), onde os arquivos novos caem: na
#     pasta real ou na área privada do pacote (LocalCache)?
#   - a chave das senhas vai pro Gerenciador de Credenciais?
#   - o que sobra depois de desinstalar o pacote?
# Cada fase acrescenta o que viu em <Saida>\relatorio.md (vira o resumo do
# job e artefato). "sondar" abre o app SEM KAMI_DATA_DIR, como a pessoa
# abriria; o e2e (kami-e2e.mjs) roda depois, com a pasta de teste dele.
param(
  [Parameter(Mandatory = $true)][ValidateSet("instalar", "sondar", "desinstalar")][string]$Fase,
  [Parameter(Mandatory = $true)][string]$Saida,
  [string]$Pacote
)
$ErrorActionPreference = "Stop"
# no PowerShell 7 do runner o módulo Appx não carrega direto ("Operation is
# not supported on this platform"); pela ponte do Windows PowerShell, sim
if ($PSVersionTable.PSEdition -eq "Core") { Import-Module Appx -UseWindowsPowerShell -WarningAction SilentlyContinue }
$NOME = "emanuel-frs.KamiDesktop"
New-Item -ItemType Directory -Path $Saida -Force | Out-Null
$relatorio = Join-Path $Saida "relatorio.md"
function Relatar([string]$texto) {
  Add-Content -Path $relatorio -Value $texto -Encoding UTF8
  Write-Host $texto
}

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class KamiPacote {
  [DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenProcess(uint acesso, bool herdar, int pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern int GetPackageFullName(IntPtr h, ref uint tamanho, StringBuilder nome);
  // Nome completo do pacote do processo, ou o motivo de não ter
  public static string De(int pid) {
    IntPtr h = OpenProcess(0x1000, false, pid); // PROCESS_QUERY_LIMITED_INFORMATION
    if (h == IntPtr.Zero) return "(sem acesso ao processo)";
    try {
      uint tamanho = 0;
      int r = GetPackageFullName(h, ref tamanho, null);
      if (r == 15700) return "(fora do pacote)"; // APPMODEL_ERROR_NO_PACKAGE
      StringBuilder nome = new StringBuilder((int)tamanho);
      r = GetPackageFullName(h, ref tamanho, nome);
      return r == 0 ? nome.ToString() : "(erro " + r + ")";
    } finally { CloseHandle(h); }
  }
}
"@

function Pacote { Get-AppxPackage -Name $NOME }
$pastaReal = Join-Path $env:APPDATA "kami"

function Listar([string]$titulo, [string]$pasta) {
  if (Test-Path $pasta) {
    $itens = Get-ChildItem $pasta -Recurse -File -ErrorAction SilentlyContinue |
      ForEach-Object { $_.FullName.Substring($pasta.Length + 1) + " (" + $_.Length + " B)" }
    Relatar "- $titulo ``$pasta``: $(if ($itens) { ($itens | Select-Object -First 25) -join '; ' } else { 'pasta vazia' })"
  } else {
    Relatar "- $titulo ``$pasta``: não existe"
  }
}

function Cofre {
  (cmdkey /list | Out-String -Width 4096) -split "`r?`n" | Where-Object { $_ -match "chave-d" } | ForEach-Object { $_.Trim() }
}

switch ($Fase) {
  "instalar" {
    Relatar "## LOJA-01 · Kami como pacote MSIX`n"
    Relatar "Windows: $((Get-CimInstance Win32_OperatingSystem).Caption) build $([Environment]::OSVersion.Version)`n"
    if (Test-Path $pastaReal) { throw "A pasta real $pastaReal já existe antes de instalar: o teste não diria nada." }
    Add-AppxPackage -Path $Pacote
    $p = Pacote
    if (-not $p) { throw "O pacote $NOME não aparece depois de Add-AppxPackage." }
    Relatar "### Instalação`n"
    Relatar "- pacote: ``$($p.PackageFullName)`` (família ``$($p.PackageFamilyName)``), assinatura $($p.SignatureKind)"
    Relatar "- instalado em: ``$($p.InstallLocation)``"
    $alias = Join-Path $env:LOCALAPPDATA "Microsoft\WindowsApps\kami-desktop.exe"
    Relatar "- alias ``kami-desktop.exe``: $(if (Test-Path $alias) { 'criado' } else { 'NÃO criado' })"
    Relatar ""
  }

  "sondar" {
    $p = Pacote
    $areaPacote = Join-Path $env:LOCALAPPDATA "Packages\$($p.PackageFamilyName)"
    $pastaVirtual = Join-Path $areaPacote "LocalCache\Roaming\kami"
    # LOJA-02: o Kami Desktop usa a pasta do próprio pacote (src-tauri/src/pacote.rs)
    $pastaPacote = Join-Path $areaPacote "LocalState\kami"
    Relatar "### App aberto pelo pacote, como a pessoa abriria`n"
    $alias = Join-Path $env:LOCALAPPDATA "Microsoft\WindowsApps\kami-desktop.exe"
    $inicio = Get-Date
    Start-Process -FilePath $alias
    $porta = $null
    for ($i = 0; $i -lt 120 -and -not $porta; $i++) {
      Start-Sleep -Seconds 1
      $porta = @((Join-Path $pastaPacote "backend_port.txt"), (Join-Path $pastaReal "backend_port.txt"), (Join-Path $pastaVirtual "backend_port.txt")) |
        Where-Object { Test-Path $_ } | Select-Object -First 1
      if (-not $porta -and (Test-Path $areaPacote)) {
        # em outro canto da área do pacote? (ex.: Local em vez de Roaming)
        $porta = Get-ChildItem $areaPacote -Recurse -Filter "backend_port.txt" -ErrorAction SilentlyContinue |
          Select-Object -First 1 -ExpandProperty FullName
      }
    }
    $kami = Get-Process -Name "kami" -ErrorAction SilentlyContinue
    $backend = Get-Process -Name "kami-backend" -ErrorAction SilentlyContinue
    foreach ($proc in @($kami) + @($backend)) {
      if ($proc) { Relatar "- processo ``$($proc.Name)`` (pid $($proc.Id)): $([KamiPacote]::De($proc.Id)) — ``$($proc.Path)``" }
    }
    if (-not $porta) {
      Listar "pasta real" $pastaReal
      Listar "área do pacote" $areaPacote
      throw "O backend não publicou a porta em 120 s (nem na pasta real, nem na área do pacote)."
    }
    $segundos = [int]((Get-Date) - $inicio).TotalSeconds
    $pastaDados = Split-Path -Parent $porta
    Relatar "- porta publicada em ``$porta`` (${segundos} s depois de abrir)"
    $onde = if ($pastaDados -eq $pastaPacote) { '**pasta do pacote** (LocalState, a do Kami Desktop)' } elseif ($pastaDados -eq $pastaReal) { '**pasta real** de AppData' } else { '**área virtualizada** de AppData' }
    Relatar "- os dados ficaram na $onde"
    if ($pastaDados -ne $pastaPacote) { throw "O Kami Desktop deveria usar $pastaPacote." }
    $numero = (Get-Content $porta -Raw).Trim()
    $saude = Invoke-RestMethod "http://127.0.0.1:$numero/health"
    $esperada = (Get-Content (Join-Path (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) "VERSION") -Raw).Trim()
    Relatar "- ``/health``: status $($saude.status), versão $($saude.version)"
    if ($saude.status -ne "ok" -or $saude.version -ne $esperada) { throw "/health inesperado (esperava ok e $esperada)." }
    $token = (Get-Content (Join-Path $pastaDados "backend_token.txt") -Raw).Trim()
    $chave = Invoke-RestMethod "http://127.0.0.1:$numero/api/seguranca/chave" -Headers @{ "X-Kami-Token" = $token }
    Relatar "- chave das senhas: $($chave.local)$(if ($chave.cofre) { " ($($chave.cofre))" })$(if ($chave.motivo) { " — $($chave.motivo)" })"
    Relatar "- entradas no Gerenciador de Credenciais: $(((Cofre) -join '; ') -replace '^$', 'nenhuma')"
    Start-Sleep -Seconds 5 # o log e o banco terminarem de ser criados
    Listar "pasta real" $pastaReal
    Listar "pasta do pacote, LocalState\kami" $pastaPacote
    Listar "área virtualizada, Roaming\kami" $pastaVirtual
    $outras = Get-ChildItem (Join-Path $areaPacote "LocalCache") -Directory -ErrorAction SilentlyContinue |
      ForEach-Object { Get-ChildItem $_.FullName -Directory | ForEach-Object { $_.Parent.Name + "\" + $_.Name } }
    Relatar "- outras pastas na área do pacote (LocalCache): $(($outras -join ', ') -replace '^$', 'nenhuma')"

    foreach ($proc in @($kami)) {
      if ($proc -and -not $proc.HasExited) {
        [void]$proc.CloseMainWindow()
        if (-not $proc.WaitForExit(15000)) { throw "A janela do Kami não fechou com CloseMainWindow()." }
      }
    }
    Start-Sleep -Seconds 3
    $sobrou = Get-Process -Name "kami-backend" -ErrorAction SilentlyContinue
    Relatar "- ao fechar a janela, o backend $(if ($sobrou) { '**ficou rodando**' } else { 'saiu junto' })"
    Relatar ""
    if ($sobrou) { throw "kami-backend.exe ficou rodando depois de fechar a janela." }
  }

  "desinstalar" {
    $p = Pacote
    $areaPacote = Join-Path $env:LOCALAPPDATA "Packages\$($p.PackageFamilyName)"
    Relatar "### Depois de desinstalar o pacote`n"
    Get-Process -Name "kami", "kami-backend" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Remove-AppxPackage -Package $p.PackageFullName
    Relatar "- pacote $(if (Pacote) { '**ainda instalado**' } else { 'removido' })"
    Listar "pasta real" $pastaReal
    Listar "área do pacote" $areaPacote
    Relatar "- Gerenciador de Credenciais: $(((Cofre) -join '; ') -replace '^$', 'nenhuma entrada do Kami')"
    $run = Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" -ErrorAction SilentlyContinue
    Relatar "- HKCU Run com Kami: $(if (($run | Out-String) -match 'kami') { 'sim' } else { 'não' })"
    Relatar ""
  }
}
