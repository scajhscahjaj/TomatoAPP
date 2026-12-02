[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$ContextPath,
  [Parameter(Mandatory = $true)]
  [string]$ReportPath
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "QualityGate.Common.ps1")

$context = Read-GateContext -ContextPath $ContextPath
$repoRoot = [IO.Path]::GetFullPath($context.projectRoot)
$expectedRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
if ($repoRoot -ne $expectedRoot) {
  throw "门禁上下文属于其他项目：$repoRoot"
}
Assert-GateContextMatchesCurrentIndex -RepoRoot $repoRoot -Context $context

$config = Get-GateConfig -RepoRoot $repoRoot
$checksPath = Join-Path $context.runDirectory "quality-checks.json"
$checks = Read-JsonFile -Path $checksPath
$report = Read-JsonFile -Path $ReportPath

if ($report.schemaVersion -ne 1 -or $report.kind -ne "quality") {
  throw "质量报告版本或类型不正确。"
}
if ([IO.Path]::GetFullPath($report.projectRoot) -ne $repoRoot) {
  throw "质量报告来自其他项目。"
}
if ($report.baseHead -ne $context.baseHead -or $report.tree -ne $context.tree) {
  throw "质量报告与当前暂存代码不一致。"
}

$findings = @()
if ($null -ne $report.findings) {
  $findings = @($report.findings)
}
$allowedSeverities = @("critical", "high", "medium", "low")
foreach ($finding in $findings) {
  if ("$($finding.severity)".ToLowerInvariant() -notin $allowedSeverities) {
    throw "质量报告包含未知严重程度：$($finding.severity)"
  }
}
$critical = @($findings | Where-Object { "$($_.severity)".ToLowerInvariant() -eq "critical" }).Count
$high = @($findings | Where-Object { "$($_.severity)".ToLowerInvariant() -eq "high" }).Count
$medium = @($findings | Where-Object { "$($_.severity)".ToLowerInvariant() -eq "medium" }).Count
$low = @($findings | Where-Object { "$($_.severity)".ToLowerInvariant() -eq "low" }).Count
$commentDensity = [double]$report.commentDensity
$typecheck = @($checks.checks | Where-Object { $_.name -eq "typecheck" })[0]
$build = @($checks.checks | Where-Object { $_.name -eq "production-build" })[0]
$diffCheck = @($checks.checks | Where-Object { $_.name -eq "staged-diff-check" })[0]
$typecheckPassed = $null -ne $typecheck -and $typecheck.exitCode -eq 0
$buildPassed = $null -ne $build -and $build.exitCode -eq 0
$diffCheckPassed = $null -ne $diffCheck -and $diffCheck.exitCode -eq 0

$errors = [Collections.Generic.List[string]]::new()
if (-not $checks.passed -or -not $typecheckPassed -or -not $buildPassed -or -not $diffCheckPassed) {
  $errors.Add("类型检查、构建或暂存差异检查未通过。")
}
$findingCounts = @{
  critical = $critical
  high = $high
  medium = $medium
  low = $low
}
$blockedFindingCount = 0
foreach ($severity in @($config.blockingSeverities)) {
  $blockedFindingCount += [int]$findingCounts["$severity"]
}
if ($blockedFindingCount -gt 0) {
  $errors.Add("质量报告包含配置为阻断级别的问题。")
}
if ($commentDensity -lt [double]$config.minimumCommentDensity) {
  $errors.Add(
    "被修改源码的注释密度不足：$([math]::Round($commentDensity * 100, 1))%。"
  )
}

$status = if ($errors.Count -eq 0) { "pass" } else { "fail" }
$markerPath = Join-Path $context.runDirectory "quality.json"
$marker = [PSCustomObject]@{
  schemaVersion = 1
  kind = "quality"
  status = $status
  projectRoot = $repoRoot
  baseHead = $context.baseHead
  tree = $context.tree
  generatedAt = Get-UtcTimestamp
  typecheckPassed = $typecheckPassed
  buildPassed = $buildPassed
  diffCheckPassed = $diffCheckPassed
  critical = $critical
  high = $high
  medium = $medium
  low = $low
  commentDensity = $commentDensity
  errors = @($errors)
  reportPath = [IO.Path]::GetFullPath($ReportPath)
}
Write-JsonFile -Path $markerPath -Value $marker
Write-Output "质量标记：$markerPath"

if ($status -ne "pass") {
  foreach ($errorMessage in $errors) {
    Write-Output "质量门禁未通过：$errorMessage"
  }
  exit 1
}
Write-Output "质量门禁通过：严重 0，高风险 0，中风险 $medium，低风险 $low。"
exit 0
