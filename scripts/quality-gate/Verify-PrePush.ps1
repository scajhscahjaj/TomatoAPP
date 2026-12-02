[CmdletBinding()]
param(
  [string]$RemoteName = "origin"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

. (Join-Path $PSScriptRoot "QualityGate.Common.ps1")

$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$config = Get-GateConfig -RepoRoot $repoRoot
if ($null -eq $config) {
  exit 0
}

$zeroHash = "0000000000000000000000000000000000000000"
$stdinText = [Console]::In.ReadToEnd()
$updates = @(
  $stdinText -split "\r?\n" |
    ForEach-Object { $_.Trim() } |
    Where-Object { $_ } |
    ForEach-Object {
      $parts = $_ -split "\s+"
      if ($parts.Count -ge 4) {
        [PSCustomObject]@{
          LocalRef = $parts[0]
          LocalSha = $parts[1]
          RemoteRef = $parts[2]
          RemoteSha = $parts[3]
        }
      }
    }
)

$commits = [Collections.Generic.HashSet[string]]::new()
foreach ($update in $updates) {
  # 删除远程分支时没有新提交需要检查。
  if ($update.LocalSha -eq $zeroHash) {
    continue
  }

  if ($update.RemoteSha -ne $zeroHash) {
    $range = "$($update.RemoteSha)..$($update.LocalSha)"
  } else {
    $range = "$($update.LocalSha) --not --remotes=$RemoteName"
  }

  $arguments = if ($update.RemoteSha -ne $zeroHash) {
    @("rev-list", $range)
  } else {
    @("rev-list", $update.LocalSha, "--not", "--remotes=$RemoteName")
  }
  $listResult = Invoke-QualityGateGit -RepoRoot $repoRoot -Arguments $arguments
  foreach ($commit in @($listResult.Text -split "\r?\n" | Where-Object { $_ })) {
    [void]$commits.Add($commit.Trim())
  }
}

$failures = [Collections.Generic.List[string]]::new()
foreach ($commit in $commits) {
  $tree = (Invoke-QualityGateGit -RepoRoot $repoRoot -Arguments @("rev-parse", "$commit^{tree}")).Text
  $parentResult = Invoke-QualityGateGit -RepoRoot $repoRoot -Arguments @(
    "rev-parse",
    "$commit^"
  ) -AllowFailure
  $baseHead = if ($parentResult.ExitCode -eq 0) { $parentResult.Text } else { "NO_HEAD" }
  $result = Test-GateRun -RepoRoot $repoRoot -BaseHead $baseHead -Tree $tree
  if (-not $result.Pass) {
    $failures.Add(
      "提交 $commit 没有有效质量门禁：$($result.Errors -join '；')"
    )
  }
}

if ($failures.Count -eq 0) {
  Write-Output "质量门禁通过，允许推送。"
  exit 0
}

foreach ($failure in $failures) {
  Write-Output "质量门禁未通过：$failure"
}
if ($config.mode -eq "advisory") {
  Write-Warning "当前是观察模式，因此本次仍允许推送；切换为 enforce 后会拒绝。"
  exit 0
}
exit 1
