[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "QualityGate.Common.ps1")

$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$identity = Get-StagedIdentity -RepoRoot $repoRoot
$result = Test-GateRun `
  -RepoRoot $repoRoot `
  -BaseHead $identity.BaseHead `
  -Tree $identity.Tree

Write-GateResult -Result $result -Stage "提交"

if ($result.Configured -and -not $result.Pass -and $result.Mode -eq "enforce") {
  exit 1
}
exit 0
