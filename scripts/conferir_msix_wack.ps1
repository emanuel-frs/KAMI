# LOJA-05: roda o Windows App Certification Kit (WACK) — a mesma bateria
# técnica que a certificação da Store roda — num .msix ASSINADO com
# certificado confiável nesta máquina (o WACK instala o pacote para testar:
# use o que sai do `gerar_msix.ps1 -AssinarParaTeste`).
#
#   pwsh scripts/conferir_msix_wack.ps1 -Pacote <assinado.msix> -Saida <pasta>
#
# Escreve <Saida>/wack.xml (relatório completo) e <Saida>/wack.md (resumo,
# que os workflows põem no resumo do job). Não falha o job: o WACK pode não
# existir no runner (o SDK nem sempre traz) e um aviso dele não deve
# segurar a release do .exe e do Linux — o resultado vai pro resumo e, se
# for FAIL, também como aviso do Actions. Quem envia à Store confere antes.
# Pacote do Kami Desktop instalado (de outro passo) atrapalha o WACK:
# desinstale antes.
param(
  [Parameter(Mandatory = $true)][string]$Pacote,
  [Parameter(Mandatory = $true)][string]$Saida
)
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Path $Saida -Force | Out-Null
$resumo = Join-Path $Saida "wack.md"
$xml = Join-Path $Saida "wack.xml"

function Resumo([string]$texto) { Add-Content -Path $resumo -Value $texto -Encoding UTF8 }
Set-Content -Path $resumo -Value "## WACK (Windows App Certification Kit)`n" -Encoding UTF8

$appcert = @(
  "${env:ProgramFiles(x86)}\Windows Kits\10\App Certification Kit\appcert.exe",
  "${env:ProgramFiles}\Windows Kits\10\App Certification Kit\appcert.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $appcert) {
  Resumo "- ⚠ o WACK (appcert.exe) não existe neste runner — confira o pacote com o WACK num Windows antes de enviar à Store."
  Write-Host "WACK não encontrado; nada a conferir."
  exit 0
}
Resumo "- appcert: ``$appcert``"

& $appcert reset | Out-Null
$inicio = Get-Date
& $appcert test -appxpackagepath ([System.IO.Path]::GetFullPath($Pacote)) -reportoutputpath $xml
$codigo = $LASTEXITCODE
Resumo "- duração: $([int]((Get-Date) - $inicio).TotalSeconds) s, código de saída $codigo"

if (-not (Test-Path $xml)) {
  Resumo "- ✗ o WACK não gerou relatório."
  Write-Host "::warning title=WACK::o WACK não gerou relatório (código $codigo)"
  exit 0
}

$relatorio = [xml](Get-Content $xml -Raw)
$geral = $relatorio.DocumentElement.GetAttribute("OVERALL_RESULT")
Resumo "- resultado geral: **$geral**`n"
Resumo "| Teste | Resultado |"
Resumo "|---|---|"
foreach ($teste in $relatorio.SelectNodes("//TEST")) {
  $no = $teste.SelectSingleNode("RESULT")
  $resultado = if ($no) { $no.InnerText.Trim() } else { "?" }
  $marca = switch ($resultado) { "PASS" { "✓" } "FAIL" { "✗" } default { "·" } }
  Resumo "| $($teste.GetAttribute("NAME") -replace '\|', '/') | $marca $resultado |"
  if ($resultado -eq "FAIL") {
    foreach ($msg in $teste.SelectNodes(".//MESSAGE")) {
      $texto = $msg.GetAttribute("TEXT"); if (-not $texto) { $texto = $msg.InnerText }
      Resumo "| ↳ $(($texto.Trim()) -replace '\|', '/') | |"
    }
  }
}
if ($geral -ne "PASS") { Write-Host "::warning title=WACK::resultado geral $geral — veja o relatório wack.xml" }
Write-Host "WACK: $geral"
