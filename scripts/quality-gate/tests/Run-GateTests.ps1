[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$sourceRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..\.."))
. (Join-Path $sourceRoot "scripts\quality-gate\QualityGate.Common.ps1")

function Invoke-TestGit {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [Parameter(Mandatory = $true)]
    [string[]]$Arguments,
    [switch]$AllowFailure
  )

  return Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments $Arguments -AllowFailure:$AllowFailure
}

function New-TestRepository {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Mode
  )

  $root = Join-Path ([IO.Path]::GetTempPath()) "fanqie-gate-test-$([Guid]::NewGuid().ToString('N'))"
  New-Item -ItemType Directory -Force -Path (Join-Path $root "scripts") | Out-Null
  Copy-Item `
    -LiteralPath (Join-Path $sourceRoot "scripts\quality-gate") `
    -Destination (Join-Path $root "scripts\quality-gate") `
    -Recurse
  Copy-Item `
    -LiteralPath (Join-Path $sourceRoot ".githooks") `
    -Destination (Join-Path $root ".githooks") `
    -Recurse

  New-Item -ItemType Directory -Force -Path (Join-Path $root ".codex") | Out-Null
  Write-JsonFile -Path (Join-Path $root ".codex\quality-gate.json") -Value ([PSCustomObject]@{
    schemaVersion = 1
    mode = $Mode
    markerMaxAgeHours = 24
    minimumCommentDensity = 0.3
    blockingSeverities = @("critical", "high")
    reviewScope = "layered"
    requiredMarkers = @("tester", "quality")
  })

  Invoke-TestGit -RepoRoot $root -Arguments @("init", "--initial-branch=main") | Out-Null
  Invoke-TestGit -RepoRoot $root -Arguments @("config", "core.hooksPath", ".githooks") | Out-Null
  Invoke-TestGit -RepoRoot $root -Arguments @("config", "user.name", "Quality Gate Test") | Out-Null
  Invoke-TestGit -RepoRoot $root -Arguments @("config", "user.email", "quality-gate@example.invalid") | Out-Null
  [IO.File]::WriteAllText(
    (Join-Path $root "app.txt"),
    "test change" + [Environment]::NewLine,
    [Text.UTF8Encoding]::new($false)
  )
  Invoke-TestGit -RepoRoot $root -Arguments @("add", "--all") | Out-Null
  return $root
}

function Write-PassingMarkers {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [string]$OverrideTree = ""
  )

  $identity = Get-StagedIdentity -RepoRoot $RepoRoot
  $tree = if ($OverrideTree) { $OverrideTree } else { $identity.Tree }
  $gitDirectory = Get-AbsoluteGitDirectory -RepoRoot $RepoRoot
  $runDirectory = Get-GateRunDirectory `
    -GitDirectory $gitDirectory `
    -BaseHead $identity.BaseHead `
    -Tree $identity.Tree
  New-Item -ItemType Directory -Force -Path $runDirectory | Out-Null

  $common = [ordered]@{
    schemaVersion = 1
    status = "pass"
    projectRoot = $RepoRoot
    baseHead = $identity.BaseHead
    tree = $tree
    generatedAt = Get-UtcTimestamp
  }
  $tester = [PSCustomObject]($common + [ordered]@{
    kind = "tester"
    commands = @(
      [PSCustomObject]@{ name = "frontend"; exitCode = 0 },
      [PSCustomObject]@{ name = "rust"; exitCode = 0 }
    )
    tests = [PSCustomObject]@{ total = 85; passed = 85; failed = 0; skipped = 0 }
  })
  $quality = [PSCustomObject]($common + [ordered]@{
    kind = "quality"
    critical = 0
    high = 0
    medium = 1
    low = 1
    commentDensity = 0.35
    typecheckPassed = $true
    buildPassed = $true
  })
  Write-JsonFile -Path (Join-Path $runDirectory "tester.json") -Value $tester
  Write-JsonFile -Path (Join-Path $runDirectory "quality.json") -Value $quality
}

function Remove-TestRepository {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot
  )

  $tempBase = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
  $resolved = [IO.Path]::GetFullPath($RepoRoot)
  if (
    $resolved.StartsWith($tempBase, [StringComparison]::OrdinalIgnoreCase) -and
    [IO.Path]::GetFileName($resolved).StartsWith("fanqie-gate-test-")
  ) {
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }
}

function Write-QualityCheckResults {
  param(
    [Parameter(Mandatory = $true)]
    [string]$ContextPath
  )

  $context = Read-GateContext -ContextPath $ContextPath
  Write-JsonFile -Path (Join-Path $context.runDirectory "quality-checks.json") -Value ([PSCustomObject]@{
    schemaVersion = 1
    projectRoot = $context.projectRoot
    baseHead = $context.baseHead
    tree = $context.tree
    generatedAt = Get-UtcTimestamp
    passed = $true
    checks = @(
      [PSCustomObject]@{ name = "typecheck"; exitCode = 0 },
      [PSCustomObject]@{ name = "production-build"; exitCode = 0 },
      [PSCustomObject]@{ name = "staged-diff-check"; exitCode = 0 }
    )
  })
  return $context
}

$results = [Collections.Generic.List[object]]::new()
try {
  $repo = New-TestRepository -Mode "advisory"
  try {
    $commit = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("commit", "-m", "advisory allows missing marker") `
      -AllowFailure
    $results.Add([PSCustomObject]@{
      Name = "观察模式允许缺失标记"
      Passed = $commit.ExitCode -eq 0
      Detail = $commit.Text
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    $contextResult = New-GateContext -RepoRoot $repo
    $context = Write-QualityCheckResults -ContextPath $contextResult.ContextPath
    $passReportPath = Join-Path $context.runDirectory "quality-report-pass.json"
    Write-JsonFile -Path $passReportPath -Value ([PSCustomObject]@{
      schemaVersion = 1
      kind = "quality"
      projectRoot = $repo
      baseHead = $context.baseHead
      tree = $context.tree
      commentDensity = 0.35
      findings = @()
    })
    $writer = Start-Process `
      -FilePath "powershell.exe" `
      -ArgumentList @(
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        (Join-Path $repo "scripts\quality-gate\Write-QualityMarker.ps1"),
        "-ContextPath",
        $contextResult.ContextPath,
        "-ReportPath",
        $passReportPath
      ) `
      -Wait `
      -PassThru `
      -WindowStyle Hidden
    $qualityMarker = Read-JsonFile -Path (Join-Path $context.runDirectory "quality.json")
    $results.Add([PSCustomObject]@{
      Name = "质量标记写入成功结果"
      Passed = $writer.ExitCode -eq 0 -and $qualityMarker.status -eq "pass"
      Detail = "ExitCode=$($writer.ExitCode), Status=$($qualityMarker.status)"
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    $contextResult = New-GateContext -RepoRoot $repo
    $context = Write-QualityCheckResults -ContextPath $contextResult.ContextPath
    $failReportPath = Join-Path $context.runDirectory "quality-report-fail.json"
    Write-JsonFile -Path $failReportPath -Value ([PSCustomObject]@{
      schemaVersion = 1
      kind = "quality"
      projectRoot = $repo
      baseHead = $context.baseHead
      tree = $context.tree
      commentDensity = 0.35
      findings = @(
        [PSCustomObject]@{
          severity = "high"
          category = "security"
          summary = "synthetic high risk"
        }
      )
    })
    $writer = Start-Process `
      -FilePath "powershell.exe" `
      -ArgumentList @(
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        (Join-Path $repo "scripts\quality-gate\Write-QualityMarker.ps1"),
        "-ContextPath",
        $contextResult.ContextPath,
        "-ReportPath",
        $failReportPath
      ) `
      -Wait `
      -PassThru `
      -WindowStyle Hidden
    $qualityMarker = Read-JsonFile -Path (Join-Path $context.runDirectory "quality.json")
    $results.Add([PSCustomObject]@{
      Name = "质量标记拒绝高风险结果"
      Passed = $writer.ExitCode -ne 0 -and $qualityMarker.status -eq "fail"
      Detail = "ExitCode=$($writer.ExitCode), Status=$($qualityMarker.status)"
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    $blocked = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("commit", "-m", "enforce blocks missing marker") `
      -AllowFailure
    $results.Add([PSCustomObject]@{
      Name = "强制模式阻止缺失标记"
      Passed = $blocked.ExitCode -ne 0
      Detail = $blocked.Text
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    Write-PassingMarkers -RepoRoot $repo
    $commit = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("commit", "-m", "valid markers pass") `
      -AllowFailure
    $bareRemote = Join-Path $repo "remote.git"
    Invoke-TestGit -RepoRoot $repo -Arguments @("init", "--bare", $bareRemote) | Out-Null
    Invoke-TestGit -RepoRoot $repo -Arguments @("remote", "add", "origin", $bareRemote) | Out-Null
    $push = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("push", "-u", "origin", "main") `
      -AllowFailure
    $results.Add([PSCustomObject]@{
      Name = "强制模式允许正确标记提交和推送"
      Passed = $commit.ExitCode -eq 0 -and $push.ExitCode -eq 0
      Detail = "$($commit.Text)`n$($push.Text)"
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    Write-PassingMarkers `
      -RepoRoot $repo `
      -OverrideTree "0000000000000000000000000000000000000000"
    $blocked = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("commit", "-m", "wrong tree must fail") `
      -AllowFailure
    $results.Add([PSCustomObject]@{
      Name = "强制模式阻止错误代码指纹"
      Passed = $blocked.ExitCode -ne 0
      Detail = $blocked.Text
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }

  $repo = New-TestRepository -Mode "enforce"
  try {
    $bypassCommit = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("commit", "--no-verify", "-m", "bypass pre-commit") `
      -AllowFailure
    $bareRemote = Join-Path $repo "remote.git"
    Invoke-TestGit -RepoRoot $repo -Arguments @("init", "--bare", $bareRemote) | Out-Null
    Invoke-TestGit -RepoRoot $repo -Arguments @("remote", "add", "origin", $bareRemote) | Out-Null
    $push = Invoke-TestGit `
      -RepoRoot $repo `
      -Arguments @("push", "-u", "origin", "main") `
      -AllowFailure
    $results.Add([PSCustomObject]@{
      Name = "强制模式阻止绕过测试后推送"
      Passed = $bypassCommit.ExitCode -eq 0 -and $push.ExitCode -ne 0
      Detail = "$($bypassCommit.Text)`n$($push.Text)"
    })
  } finally {
    Remove-TestRepository -RepoRoot $repo
  }
} catch {
  $results.Add([PSCustomObject]@{
    Name = "测试执行异常"
    Passed = $false
    Detail = $_.Exception.Message
  })
}

$results | Format-Table Name, Passed, Detail -Wrap -AutoSize
$failed = @($results | Where-Object { -not $_.Passed })
if ($failed.Count -gt 0) {
  exit 1
}
Write-Output "质量门禁测试全部通过。"
exit 0
