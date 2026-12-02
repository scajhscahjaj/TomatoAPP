[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function Invoke-QualityGateGit {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [Parameter(Mandatory = $true)]
    [string[]]$Arguments,
    [switch]$AllowFailure
  )

  # Git 的输出同时包含正常信息和错误信息；这里统一收集，便于调用方判断真实退出码。
  $previousErrorPreference = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = @(& git -C $RepoRoot @Arguments 2>&1)
    $exitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousErrorPreference
  }

  $text = ($output | ForEach-Object { $_.ToString() }) -join "`n"
  if (-not $AllowFailure -and $exitCode -ne 0) {
    throw "Git 命令失败：git $($Arguments -join ' ')`n$($text.Trim())"
  }

  return [PSCustomObject]@{
    ExitCode = $exitCode
    Text = $text.Trim()
  }
}

function Get-UtcTimestamp {
  return (Get-Date).ToUniversalTime().ToString("o")
}

function Write-JsonFile {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path,
    [Parameter(Mandatory = $true)]
    [object]$Value
  )

  # 使用无 BOM 的 UTF-8，避免其他工具把 BOM 误当成 JSON 内容。
  $parent = Split-Path -Parent $Path
  if ($parent) {
    New-Item -ItemType Directory -Force -Path $parent | Out-Null
  }
  $json = $Value | ConvertTo-Json -Depth 16
  [IO.File]::WriteAllText(
    $Path,
    $json + [Environment]::NewLine,
    [Text.UTF8Encoding]::new($false)
  )
}

function Read-JsonFile {
  param(
    [Parameter(Mandatory = $true)]
    [string]$Path
  )

  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    throw "找不到 JSON 文件：$Path"
  }
  return (Get-Content -Raw -Encoding UTF8 -LiteralPath $Path | ConvertFrom-Json)
}

function Get-GateConfig {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot
  )

  $configPath = Join-Path $RepoRoot ".codex\quality-gate.json"
  if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) {
    return $null
  }

  $config = Read-JsonFile -Path $configPath
  if ($config.schemaVersion -ne 1) {
    throw "不支持的质量门禁配置版本：$($config.schemaVersion)"
  }
  if ($config.mode -notin @("advisory", "enforce")) {
    throw "质量门禁 mode 只能是 advisory 或 enforce。"
  }
  return $config
}

function Get-AbsoluteGitDirectory {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot
  )

  $result = Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments @("rev-parse", "--git-dir")
  if ([IO.Path]::IsPathRooted($result.Text)) {
    return [IO.Path]::GetFullPath($result.Text)
  }
  return [IO.Path]::GetFullPath((Join-Path $RepoRoot $result.Text))
}

function Get-StagedIdentity {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot
  )

  $headResult = Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments @("rev-parse", "HEAD") -AllowFailure
  $baseHead = if ($headResult.ExitCode -eq 0) { $headResult.Text } else { "NO_HEAD" }
  $tree = (Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments @("write-tree")).Text
  $branch = (Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments @("branch", "--show-current")).Text
  $changedText = (Invoke-QualityGateGit -RepoRoot $RepoRoot -Arguments @(
    "diff",
    "--cached",
    "--name-only"
  )).Text
  $changedFiles = @(
    $changedText -split "\r?\n" |
      ForEach-Object { $_.Trim() } |
      Where-Object { $_ }
  )

  return [PSCustomObject]@{
    BaseHead = $baseHead
    Tree = $tree
    Branch = $branch
    ChangedFiles = $changedFiles
  }
}

function Get-GateRunDirectory {
  param(
    [Parameter(Mandatory = $true)]
    [string]$GitDirectory,
    [Parameter(Mandatory = $true)]
    [string]$BaseHead,
    [Parameter(Mandatory = $true)]
    [string]$Tree
  )

  # base 与 tree 共同标识“从哪个提交检查到哪份暂存代码”，防止复用旧结果。
  return Join-Path $GitDirectory "codex-quality-gate\runs\${BaseHead}__${Tree}"
}

function New-GateContext {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot
  )

  $config = Get-GateConfig -RepoRoot $RepoRoot
  if ($null -eq $config) {
    throw "项目没有 .codex\quality-gate.json，无法创建质量门禁上下文。"
  }

  $identity = Get-StagedIdentity -RepoRoot $RepoRoot
  $gitDirectory = Get-AbsoluteGitDirectory -RepoRoot $RepoRoot
  $runDirectory = Get-GateRunDirectory `
    -GitDirectory $gitDirectory `
    -BaseHead $identity.BaseHead `
    -Tree $identity.Tree
  $contextPath = Join-Path $runDirectory "context.json"
  $context = [PSCustomObject]@{
    schemaVersion = 1
    projectRoot = [IO.Path]::GetFullPath($RepoRoot)
    gitDirectory = $gitDirectory
    runDirectory = $runDirectory
    branch = $identity.Branch
    baseHead = $identity.BaseHead
    tree = $identity.Tree
    changedFiles = @($identity.ChangedFiles)
    mode = $config.mode
    createdAt = Get-UtcTimestamp
  }
  Write-JsonFile -Path $contextPath -Value $context
  return [PSCustomObject]@{
    Context = $context
    ContextPath = $contextPath
  }
}

function Read-GateContext {
  param(
    [Parameter(Mandatory = $true)]
    [string]$ContextPath
  )

  $context = Read-JsonFile -Path $ContextPath
  if ($context.schemaVersion -ne 1) {
    throw "不支持的门禁上下文版本：$($context.schemaVersion)"
  }
  return $context
}

function Assert-GateContextMatchesCurrentIndex {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [Parameter(Mandatory = $true)]
    [object]$Context
  )

  $identity = Get-StagedIdentity -RepoRoot $RepoRoot
  if ($identity.BaseHead -ne $Context.baseHead -or $identity.Tree -ne $Context.tree) {
    throw "暂存代码在检查期间发生变化，请重新执行质量门禁。"
  }
}

function Test-GateMarker {
  param(
    [Parameter(Mandatory = $true)]
    [string]$MarkerPath,
    [Parameter(Mandatory = $true)]
    [string]$ExpectedKind,
    [Parameter(Mandatory = $true)]
    [object]$Config,
    [Parameter(Mandatory = $true)]
    [object]$Context
  )

  $errors = [Collections.Generic.List[string]]::new()
  if (-not (Test-Path -LiteralPath $MarkerPath -PathType Leaf)) {
    $errors.Add("缺少 $ExpectedKind 通过标记。")
    return [PSCustomObject]@{ Pass = $false; Errors = @($errors); Marker = $null }
  }

  try {
    $marker = Read-JsonFile -Path $MarkerPath
  } catch {
    $errors.Add("$ExpectedKind 标记不是有效 JSON：$($_.Exception.Message)")
    return [PSCustomObject]@{ Pass = $false; Errors = @($errors); Marker = $null }
  }

  if ($marker.schemaVersion -ne 1) {
    $errors.Add("$ExpectedKind 标记版本不受支持。")
  }
  if ($marker.kind -ne $ExpectedKind) {
    $errors.Add("标记类型错误，期望 $ExpectedKind，实际 $($marker.kind)。")
  }
  if ($marker.status -ne "pass") {
    $errors.Add("$ExpectedKind 标记状态不是 pass。")
  }
  if ([IO.Path]::GetFullPath($marker.projectRoot) -ne [IO.Path]::GetFullPath($Context.projectRoot)) {
    $errors.Add("$ExpectedKind 标记来自其他项目。")
  }
  if ($marker.baseHead -ne $Context.baseHead -or $marker.tree -ne $Context.tree) {
    $errors.Add("$ExpectedKind 标记与当前暂存代码不一致。")
  }

  try {
    $generatedAt = [DateTimeOffset]::Parse($marker.generatedAt)
    $ageHours = ((Get-Date).ToUniversalTime() - $generatedAt.UtcDateTime).TotalHours
    if ($ageHours -gt [double]$Config.markerMaxAgeHours) {
      $errors.Add("$ExpectedKind 标记已超过 $($Config.markerMaxAgeHours) 小时。")
    }
    if ($ageHours -lt -0.1) {
      $errors.Add("$ExpectedKind 标记时间晚于当前时间。")
    }
  } catch {
    $errors.Add("$ExpectedKind 标记的生成时间无效。")
  }

  if ($ExpectedKind -eq "tester") {
    if ($marker.tests.failed -ne 0) {
      $errors.Add("单元测试存在失败项。")
    }
    if ($marker.tests.total -le 0) {
      $errors.Add("单元测试没有记录到任何测试。")
    }
    foreach ($command in @($marker.commands)) {
      if ($command.exitCode -ne 0) {
        $errors.Add("测试命令失败：$($command.name)")
      }
    }
  }

  if ($ExpectedKind -eq "quality") {
    $blockedFindingCount = 0
    foreach ($severity in @($Config.blockingSeverities)) {
      $blockedFindingCount += [int]$marker.$severity
    }
    if ($blockedFindingCount -gt 0) {
      $errors.Add("质量检查存在配置为阻断级别的问题。")
    }
    if ([double]$marker.commentDensity -lt [double]$Config.minimumCommentDensity) {
      $errors.Add(
        "注释密度 $([math]::Round([double]$marker.commentDensity * 100, 1))%，低于 $([math]::Round([double]$Config.minimumCommentDensity * 100, 0))%。"
      )
    }
    if (-not $marker.typecheckPassed -or -not $marker.buildPassed) {
      $errors.Add("类型检查或构建未通过。")
    }
  }

  return [PSCustomObject]@{
    Pass = ($errors.Count -eq 0)
    Errors = @($errors)
    Marker = $marker
  }
}

function Test-GateRun {
  param(
    [Parameter(Mandatory = $true)]
    [string]$RepoRoot,
    [Parameter(Mandatory = $true)]
    [string]$BaseHead,
    [Parameter(Mandatory = $true)]
    [string]$Tree
  )

  $config = Get-GateConfig -RepoRoot $RepoRoot
  if ($null -eq $config) {
    return [PSCustomObject]@{
      Configured = $false
      Pass = $true
      Mode = "disabled"
      Errors = @()
      Warnings = @()
      RunDirectory = $null
      Markers = @()
    }
  }

  $gitDirectory = Get-AbsoluteGitDirectory -RepoRoot $RepoRoot
  $runDirectory = Get-GateRunDirectory `
    -GitDirectory $gitDirectory `
    -BaseHead $BaseHead `
    -Tree $Tree
  $context = [PSCustomObject]@{
    projectRoot = [IO.Path]::GetFullPath($RepoRoot)
    baseHead = $BaseHead
    tree = $Tree
  }

  $errors = [Collections.Generic.List[string]]::new()
  $warnings = [Collections.Generic.List[string]]::new()
  $markers = [Collections.Generic.List[object]]::new()

  foreach ($kind in @($config.requiredMarkers)) {
    $markerPath = Join-Path $runDirectory "$kind.json"
    $result = Test-GateMarker `
      -MarkerPath $markerPath `
      -ExpectedKind $kind `
      -Config $config `
      -Context $context
    foreach ($message in @($result.Errors)) {
      $errors.Add($message)
    }
    if ($null -ne $result.Marker) {
      $markers.Add($result.Marker)
      if ($kind -eq "quality" -and $result.Marker.medium -gt 0) {
        $warnings.Add("质量检查有 $($result.Marker.medium) 个中风险问题。")
      }
      if ($kind -eq "quality" -and $result.Marker.low -gt 0) {
        $warnings.Add("质量检查有 $($result.Marker.low) 个低风险问题。")
      }
    }
  }

  return [PSCustomObject]@{
    Configured = $true
    Pass = ($errors.Count -eq 0)
    Mode = $config.mode
    Errors = @($errors)
    Warnings = @($warnings)
    RunDirectory = $runDirectory
    Markers = @($markers)
  }
}

function Write-GateResult {
  param(
    [Parameter(Mandatory = $true)]
    [object]$Result,
    [Parameter(Mandatory = $true)]
    [string]$Stage
  )

  if (-not $Result.Configured) {
    Write-Output "质量门禁未配置，$Stage 不执行 Git 门禁检查。"
    return
  }

  Write-Output "质量门禁模式：$($Result.Mode)"
  Write-Output "门禁运行目录：$($Result.RunDirectory)"
  foreach ($warning in @($Result.Warnings)) {
    Write-Warning $warning
  }
  if ($Result.Pass) {
    Write-Output "质量门禁通过，允许 $Stage。"
    return
  }

  foreach ($errorMessage in @($Result.Errors)) {
    Write-Output "质量门禁未通过：$errorMessage"
  }
  if ($Result.Mode -eq "advisory") {
    Write-Warning "当前是观察模式，因此本次仍允许 $Stage；切换为 enforce 后会拒绝。"
  }
}
