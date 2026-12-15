# LOJA-03 (P-198): a prova, num Windows de verdade (CI), de que o Kami
# Desktop (pacote da Store) copia os dados do Kami do .exe nas condições
# combinadas:
#   1. o Kami do .exe instalado (NSIS) e com dados: uma nota e uma conta de
#      e-mail com senha salva (a chave dela vai pro Gerenciador de Credenciais);
#   2. com o Kami antigo ABERTO, o Kami Desktop não copia: fica pendente,
#      sem banco, e a API responde 423 "migracao_pendente";
#   3. fechado o antigo, "tentar de novo" copia: a nota e a senha (decifrada)
#      aparecem no Kami Desktop;
#   4. o Kami Desktop passa a usar a PRÓPRIA cópia: uma nota nova dele não
#      aparece no banco antigo, e nenhum arquivo da pasta antiga mudou (hash);
#   5. desinstalado o .exe COM "remover dados" (/APAGARDADOS, o caso mais
#      duro: apaga %APPDATA%\kami e as chaves "chave-dos-segredos-<hex>"), o
#      Kami Desktop abre com tudo, inclusive a senha, e não copia de novo.
#
#   pwsh tests/e2e/msix-migracao.ps1 -Instalador <setup.exe do NSIS> -Pacote <kami-desktop.msix> -Saida <pasta>
param(
  [Parameter(Mandatory = $true)][string]$Instalador,
  [Parameter(Mandatory = $true)][string]$Pacote,
  [Parameter(Mandatory = $true)][string]$Saida
)
$ErrorActionPreference = "Stop"
if ($PSVersionTable.PSEdition -eq "Core") { Import-Module Appx -UseWindowsPowerShell -WarningAction SilentlyContinue }
New-Item -ItemType Directory -Path $Saida -Force | Out-Null
$relatorio = Join-Path $Saida "relatorio-migracao.md"
$falhas = New-Object System.Collections.Generic.List[string]
function Relatar([string]$texto) { Add-Content -Path $relatorio -Value $texto -Encoding UTF8; Write-Host $texto }
function Conferir([bool]$ok, [string]$o_que) {
  if ($ok) { Relatar "- ✓ $o_que" } else { Relatar "- ✗ **$o_que**"; $falhas.Add($o_que) }
}

$antiga = Join-Path $env:APPDATA "kami"
$alias = Join-Path $env:LOCALAPPDATA "Microsoft\WindowsApps\kami-desktop.exe"

function Esperar-Conexao([string]$pasta, [int]$segundos = 120) {
  $porta = Join-Path $pasta "backend_port.txt"
  for ($i = 0; $i -lt $segundos; $i++) {
    if (Test-Path $porta) {
      $numero = (Get-Content $porta -Raw).Trim()
      try {
        Invoke-RestMethod "http://127.0.0.1:$numero/health" | Out-Null
        return @{ porta = $numero; token = (Get-Content (Join-Path $pasta "backend_token.txt") -Raw).Trim() }
      } catch { }
    }
    Start-Sleep -Seconds 1
  }
  throw "O backend não publicou a porta em $pasta em $segundos s."
}

function Api($conexao, [string]$metodo, [string]$caminho, $corpo = $null) {
  $params = @{
    Uri = "http://127.0.0.1:$($conexao.porta)$caminho"; Method = $metodo
    Headers = @{ "X-Kami-Token" = $conexao.token }; ContentType = "application/json"
    SkipHttpErrorCheck = $true; StatusCodeVariable = "status"
  }
  if ($null -ne $corpo) { $params.Body = ($corpo | ConvertTo-Json -Compress) }
  $resposta = Invoke-RestMethod @params
  return @{ status = $status; corpo = $resposta }
}

function Processos-Kami([bool]$doPacote) {
  Get-Process -Name "kami", "kami-backend" -ErrorAction SilentlyContinue |
    Where-Object { ($_.Path -like "*\WindowsApps\*") -eq $doPacote }
}

function Fechar-Kami([bool]$doPacote) {
  foreach ($p in @(Processos-Kami $doPacote | Where-Object { $_.Name -eq "kami" })) {
    [void]$p.CloseMainWindow()
    [void]$p.WaitForExit(15000)
  }
  for ($i = 0; $i -lt 30 -and (Processos-Kami $doPacote); $i++) { Start-Sleep -Seconds 1 }
  if (Processos-Kami $doPacote) { throw "O Kami $(if ($doPacote) { 'Desktop' } else { 'do .exe' }) não fechou." }
  # o webview (msedgewebview2) sai uns segundos depois do kami.exe e segura o
  # lockfile da pasta dele até lá
  $id = if ($doPacote) { "com.kami.desktop" } else { "com.kami.app" }
  for ($i = 0; $i -lt 30 -and (Webview-De $id); $i++) { Start-Sleep -Seconds 1 }
}

function Webview-De([string]$id) {
  Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like "*\$id\EBWebView*" }
}

function Hashes([string]$pasta) {
  $h = @{}
  Get-ChildItem $pasta -Recurse -File | ForEach-Object {
    # um arquivo ainda travado entra como "(em uso)": tem que estar igual depois também
    $arquivo = $_
    $hash = try { (Get-FileHash $arquivo.FullName -Algorithm SHA256 -ErrorAction Stop).Hash } catch { "(em uso) $($arquivo.Length)" }
    $h[$arquivo.FullName.Substring($pasta.Length + 1)] = $hash
  }
  return $h
}

function Titulos($conexao) { (Api $conexao GET "/api/organizacao/notas").corpo | ForEach-Object { $_.titulo } }

function Senha-Abre($conexao, [string]$conta) {
  # o sync de um IMAP inexistente falha na CONEXÃO — só chega lá se a senha decifrou
  $r = Api $conexao POST "/api/organizacao/email-accounts/$conta/sync"
  return ($r.corpo.detail -match "conectar")
}

Relatar "## LOJA-03 · Do Kami do .exe pro Kami Desktop`n"

# ── 1. o Kami do .exe, com dados ───────────────────────────────────────
Start-Process -FilePath $Instalador -ArgumentList "/S" -Wait
$exe = Get-ChildItem @($env:LOCALAPPDATA, $env:APPDATA) -Filter "kami.exe" -File -Recurse -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -notlike "*\WindowsApps\*" } | Select-Object -First 1
if (-not $exe) { throw "kami.exe do NSIS não encontrado." }
Start-Process -FilePath $exe.FullName
$velho = Esperar-Conexao $antiga
Api $velho PUT "/api/perfil" @{ idioma = "pt" } | Out-Null
$notaVelha = Api $velho POST "/api/organizacao/notas" @{ titulo = "nota do kami antigo" }
if ($notaVelha.status -ne 201) { throw "nota no Kami do .exe: $($notaVelha.status) $($notaVelha.corpo | ConvertTo-Json -Compress)" }
$conta = (Api $velho POST "/api/organizacao/email-accounts" @{ label = "e2e"; imap_host = "127.0.0.1"; imap_port = 1; username = "e2e@exemplo.invalid"; app_password = "senha-e2e" }).corpo.id
Conferir (Senha-Abre $velho $conta) "Kami do .exe instalado, com uma nota e uma senha salva"
Fechar-Kami $false

# ── 2. Kami antigo aberto: o Kami Desktop espera ───────────────────────
Start-Process -FilePath $exe.FullName
Esperar-Conexao $antiga | Out-Null
Add-AppxPackage -Path $Pacote
$familia = (Get-AppxPackage -Name "emanuel-frs.KamiDesktop").PackageFamilyName
$nova = Join-Path $env:LOCALAPPDATA "Packages\$familia\LocalState\kami"
Start-Process -FilePath $alias
$desktop = Esperar-Conexao $nova
$estado = (Api $desktop GET "/api/sistema/migracao-exe").corpo
Conferir ($estado.pendente -and $estado.motivo -eq "antigo_aberto") "com o Kami antigo aberto, a cópia espera (pendente: $($estado.pendente), motivo: $($estado.motivo))"
Conferir (-not (Test-Path (Join-Path $nova "kami.db"))) "sem banco no Kami Desktop enquanto espera"
Conferir ((Api $desktop GET "/api/perfil").status -eq 423) "a API responde 423 enquanto espera"
$r = (Api $desktop POST "/api/sistema/migracao-exe/tentar").corpo
Conferir ($r.pendente -and $r.motivo -eq "antigo_aberto") "tentar com o antigo ainda aberto continua esperando"

# ── 3. fechado o antigo, copia ─────────────────────────────────────────
Fechar-Kami $false
# o retrato da pasta antiga daqui em diante: nada do Kami Desktop pode mudá-la
$antes = Hashes $antiga
# e a pasta do webview do Kami antigo (o Kami Desktop tem identificador próprio)
$webview = Join-Path $env:LOCALAPPDATA "com.kami.app"
$antesWeb = Hashes $webview
Relatar "- webview do Kami antigo: $($antesWeb.Count) arquivos"
Relatar "- pasta antiga: $($antes.Count) arquivos ($((($antes.Keys | Sort-Object) -join ', ')))"
$r = (Api $desktop POST "/api/sistema/migracao-exe/tentar").corpo
Conferir ((-not $r.pendente) -and $r.estado -eq "feita") "fechado o antigo, a cópia acontece (estado: $($r.estado), erro: $($r.erro))"
Conferir ((Titulos $desktop) -contains "nota do kami antigo") "a nota do Kami antigo aparece no Kami Desktop"
Conferir (Senha-Abre $desktop $conta) "a senha salva no Kami antigo abre no Kami Desktop"
$cofre = (cmdkey /list | Out-String -Width 4096)
Conferir ($cofre -match "chave-dos-segredos-loja-[0-9a-f]{16}") "a chave das senhas do Kami Desktop está no cofre, com o nome dele"

# ── 4. cada um com o seu ───────────────────────────────────────────────
$notaNova = Api $desktop POST "/api/organizacao/notas" @{ titulo = "nota do kami desktop" }
Conferir ($notaNova.status -eq 201) "nota nova criada no Kami Desktop (status $($notaNova.status))"
Fechar-Kami $true
$depois = Hashes $antiga
$iguais = ($depois.Count -eq $antes.Count) -and -not ($antes.Keys | Where-Object { $depois[$_] -ne $antes[$_] })
Conferir $iguais "nenhum arquivo da pasta do Kami antigo mudou (hash de $($antes.Count) arquivos)"
$depoisWeb = Hashes $webview
$iguaisWeb = ($depoisWeb.Count -eq $antesWeb.Count) -and -not ($antesWeb.Keys | Where-Object { $depoisWeb[$_] -ne $antesWeb[$_] })
Conferir $iguaisWeb "a pasta do webview do Kami antigo também não mudou (hash de $($antesWeb.Count) arquivos)"
$titulosAntigos = python -c "import sqlite3,sys; c=sqlite3.connect('file:'+sys.argv[1]+'?mode=ro&immutable=1', uri=True); print('|'.join(r[0] for r in c.execute('SELECT titulo FROM notas')))" (Join-Path $antiga "kami.db")
Conferir (-not ($titulosAntigos -split '\|' -contains "nota do kami desktop")) "a nota nova do Kami Desktop não está no banco do Kami antigo"
$virtual = Join-Path $env:LOCALAPPDATA "Packages\$familia\LocalCache\Roaming\kami"
Relatar "- área virtualizada de AppData do pacote: $(if (Test-Path $virtual) { (Get-ChildItem $virtual -Recurse -File | ForEach-Object Name) -join ', ' } else { 'não existe' })"

# ── 5. sem o .exe (e sem os dados dele) ─────────────────────────────────
$desinstalador = Join-Path $exe.DirectoryName "uninstall.exe"
Start-Process -FilePath $desinstalador -ArgumentList "/S", "/APAGARDADOS" -Wait
for ($i = 0; $i -lt 60 -and (Test-Path $exe.FullName); $i++) { Start-Sleep -Seconds 1 } # o desinstalador continua de uma cópia em %TEMP%
for ($i = 0; $i -lt 30 -and (Test-Path $antiga); $i++) { Start-Sleep -Seconds 1 }
Conferir (-not (Test-Path $exe.FullName)) "o Kami do .exe foi desinstalado (com /APAGARDADOS)"
Relatar "- pasta do Kami antigo depois: $(if (Test-Path $antiga) { 'ainda existe' } else { 'apagada pelo desinstalador' })"
Start-Process -FilePath $alias
$desktop = Esperar-Conexao $nova
$titulos = Titulos $desktop
Conferir (($titulos -contains "nota do kami antigo") -and ($titulos -contains "nota do kami desktop")) "o Kami Desktop abre com as duas notas"
Conferir (Senha-Abre $desktop $conta) "a senha salva continua abrindo no Kami Desktop"
$estado = (Api $desktop GET "/api/sistema/migracao-exe").corpo
Conferir ((-not $estado.pendente) -and $estado.estado -eq "feita") "a cópia não acontece de novo (estado: $($estado.estado))"
Fechar-Kami $true
Remove-AppxPackage -Package (Get-AppxPackage -Name "emanuel-frs.KamiDesktop").PackageFullName
Relatar ""

if ($falhas.Count) { throw "$($falhas.Count) falha(s) na cópia do Kami do .exe: $($falhas -join '; ')" }
