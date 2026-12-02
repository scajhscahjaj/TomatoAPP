[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$ContextPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "QualityGate.Common.ps1")

function Write-CommandLog {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,
    [Parameter(Mandatory = $true)]
    [object[]]$Output
  )

  $text = ($Output | ForEach-Object { $_.ToString() }) -join [Environment]::NewLine
  [IO.File]::WriteAllText(
    $Path,
    $text + [Environment]::NewLine,
    [Text.UTF8Encoding]::new($false)
  )
}

function Invoke-GateCommand {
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

  Write-Host ""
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

  Write-CommandLog -Path $LogPath -Output $output
  # 控制台日志使用 Write-Host，避免混入函数返回值；函数只返回结构化命令结果。
  $output | ForEach-Object { Write-Host $_ }
  return [PSCustomObject]@{
    name = $Name
    command = "$FilePath $($Arguments -join ' ')"
    exitCode = $exitCode
    log = $LogPath
  }
}

function Get-VitestCounts {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Text
  )

  $passed = 0
  $failed = 0
  $skipped = 0
  if ($Text -match "(?m)^\s*Tests\s+(\d+)\s+passed") {
    $passed += [int]$Matches[1]
  }
  if ($Text -match "(?m)^\s*Tests\s+.*?(\d+)\s+failed") {
    $failed += [int]$Matches[1]
  }
  if ($Text -match "(?m)^\s*Tests\s+.*?(\d+)\s+skipped") {
    $skipped += [int]$Matches[1]
  }
  return [PSCustomObject]@{
    Passed = $passed
    Failed = $failed
    Skipped = $skipped
  }
}

function Get-RustCounts {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Text
  )

  $passed = 0
  $failed = 0
  $skipped = 0
  foreach ($match in [regex]::Matches(
    $Text,
    "(?m)^test result: .*?(\d+) passed; (\d+) failed; (\d+) ignored"
  )) {
    $passed += [int]$match.Groups[1].Value
    $failed += [int]$match.Groups[2].Value
    $skipped += [int]$match.Groups[3].Value
  }
  return [PSCustomObject]@{
    Passed = $passed
    Failed = $failed
    Skipped = $skipped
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

$frontendLog = Join-Path $logDirectory "frontend-tests.log"
$rustLog = Join-Path $logDirectory "rust-tests.log"
$commands = @(
  Invoke-GateCommand `
    -Name "frontend-unit-tests" `
    -WorkingDirectory $appRoot `
    -FilePath "npm" `
    -Arguments @("test") `
    -LogPath $frontendLog
  Invoke-GateCommand `
    -Name "rust-tests" `
    -WorkingDirectory $appRoot `
    -FilePath "cargo" `
    -Arguments @("test", "--manifest-path", ".\src-tauri\Cargo.toml") `
    -LogPath $rustLog
)

$frontendCounts = Get-VitestCounts -Text (Get-Content -Raw -LiteralPath $frontendLog)
$rustCounts = Get-RustCounts -Text (Get-Content -Raw -LiteralPath $rustLog)
$passed = $frontendCounts.Passed + $rustCounts.Passed
$failed = $frontendCounts.Failed + $rustCounts.Failed
$skipped = $frontendCounts.Skipped + $rustCounts.Skipped
$commandFailures = @($commands | Where-Object { $_.exitCode -ne 0 })

try {
  Assert-GateContextMatchesCurrentIndex -RepoRoot $repoRoot -Context $context
  $contextStable = $true
} catch {
  $contextStable = $false
  Write-Output $_.Exception.Message
}

$status = if ($failed -eq 0 -and $passed -gt 0 -and $commandFailures.Count -eq 0 -and $contextStable) {
  "pass"
} else {
  "fail"
}
$markerPath = Join-Path $context.runDirectory "tester.json"
$marker = [PSCustomObject]@{
  schemaVersion = 1
  kind = "tester"
  status = $status
  projectRoot = $repoRoot
  baseHead = $context.baseHead
  tree = $context.tree
  generatedAt = Get-UtcTimestamp
  commands = $commands
  tests = [PSCustomObject]@{
    total = $passed + $failed + $skipped
    passed = $passed
    failed = $failed
    skipped = $skipped
  }
  contextStable = $contextStable
}
Write-JsonFile -Path $markerPath -Value $marker
Write-Output ""
Write-Output "测试标记：$markerPath"
Write-Output "测试结果：通过 $passed，失败 $failed，跳过 $skipped"

if ($status -ne "pass") {
  exit 1
}
exit 0
