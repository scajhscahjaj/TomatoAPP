[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# 安装脚本只修改当前仓库的本地 Git 配置，不修改全局 Git 或其他项目。
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$preCommit = Join-Path $repoRoot ".githooks\pre-commit"
$prePush = Join-Path $repoRoot ".githooks\pre-push"

if (-not (Test-Path -LiteralPath $preCommit -PathType Leaf)) {
  throw "缺少 pre-commit Hook：$preCommit"
}
if (-not (Test-Path -LiteralPath $prePush -PathType Leaf)) {
  throw "缺少 pre-push Hook：$prePush"
}

& git -C $repoRoot config core.hooksPath ".githooks"
if ($LASTEXITCODE -ne 0) {
  throw "无法设置当前仓库的 core.hooksPath。"
}

Write-Output "Git 质量门禁 Hook 已安装。"
Write-Output "仓库：$repoRoot"
Write-Output "Hook 目录：.githooks"
Write-Output "当前模式以 .codex\quality-gate.json 为准。"
