[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$ContextPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "QualityGate.Common.ps1")

function Invoke-QualityCommand {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Name,
    [Parameter(Mandatory = $true)]
    [string]$WorkingDirectory,
    [Parameter(Mandatory = $true)]
    [string]$FilePath,
    [Parameter(Mandatory = $true)]
    [string[]]$Arguments,
    [Parameter(Mandatory = $true)]
    [string]$LogPath
  )

  Write-Host "执行 $Name：$FilePath $($Arguments -join ' ')"
  $previousErrorPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    Push-Location $WorkingDirectory
    $output = @(& $FilePath @Arguments 2>&1)
    $exitCode = $LASTEXITCODE
  } finally {
    Pop-Location
    $ErrorActionPreference = $previousErrorPreference
  }

  $text = ($output | ForEach-Object { $_.ToString() }) -join [Environment]::NewLine
  [IO.File]::WriteAllText(
    $LogPath,
    $text + [Environment]::NewLine,
    [Text.UTF8Encoding]::new($false)
  )
  # 控制台日志使用 Write-Host，确保调用方只会收集到表示退出码的对象。
  $output | ForEach-Object { Write-Host $_ }

  return [PSCustomObject]@{
    name = $Name
    command = "$FilePath $($Arguments -join ' ')"
    exitCode = $exitCode
    log = $LogPath
  }
}

$context = Read-GateContext -ContextPath $ContextPath
$repoRoot = [IO.Path]::GetFullPath($context.projectRoot)
$expectedRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
if ($repoRoot -ne $expectedRoot) {
  throw "门禁上下文属于其他项目：$repoRoot"
}

Assert-GateContextMatchesCurrentIndex -RepoRoot $repoRoot -Context $context
$appRoot = Join-Path $repoRoot "app"
$logDirectory = Join-Path $context.runDirectory "logs"
New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
. (Join-Path $appRoot "scripts\dev-env.ps1")

$checks = @(
  Invoke-QualityCommand `
    -Name "typecheck" `
    -WorkingDirectory $appRoot `
    -FilePath "npm" `
    -Arguments @("run", "check") `
    -LogPath (Join-Path $logDirectory "typecheck.log")
  Invoke-QualityCommand `
    -Name "production-build" `
    -WorkingDirectory $appRoot `
    -FilePath "npm" `
    -Arguments @("run", "build") `
    -LogPath (Join-Path $logDirectory "build.log")
  Invoke-QualityCommand `
    -Name "staged-diff-check" `
    -WorkingDirectory $repoRoot `
    -FilePath "git" `
    -Arguments @("diff", "--cached", "--check") `
    -LogPath (Join-Path $logDirectory "diff-check.log")
)

$resultPath = Join-Path $context.runDirectory "quality-checks.json"
$failedChecks = @($checks | Where-Object { $_.exitCode -ne 0 })
$payload = [PSCustomObject]@{
  schemaVersion = 1
  projectRoot = $repoRoot
  baseHead = $context.baseHead
  tree = $context.tree
  generatedAt = Get-UtcTimestamp
  checks = $checks
  passed = ($failedChecks.Count -eq 0)
}
Write-JsonFile -Path $resultPath -Value $payload
Write-Output "自动质量检查结果：$resultPath"

if ($failedChecks.Count -gt 0) {
  exit 1
}
exit 0
