$ErrorActionPreference = "Stop"

$toolRoot = "E:\BlackHorseDevTools"
$cargoBin = Join-Path $toolRoot "cargo\bin"

if (-not (Test-Path -LiteralPath (Join-Path $cargoBin "cargo.exe"))) {
  throw "Rust 工具链不存在：$cargoBin"
}

$env:RUSTUP_HOME = Join-Path $toolRoot "rustup"
$env:CARGO_HOME = Join-Path $toolRoot "cargo"
$env:PATH = "$cargoBin;$env:PATH"

$vswhere = "C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path -LiteralPath $vswhere) {
  $vsInstall = & $vswhere -latest -products * `
    -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 `
    -property installationPath

  if (-not $vsInstall) {
    throw "Microsoft C++ Build Tools 未安装完整。"
  }

  $vsDevCmd = Join-Path $vsInstall "Common7\Tools\VsDevCmd.bat"
  if (-not (Test-Path -LiteralPath $vsDevCmd)) {
    throw "找不到 Visual Studio 编译环境：$vsDevCmd"
  }

  $environmentLines = & cmd.exe /s /c "`"$vsDevCmd`" -arch=x64 -host_arch=x64 >nul && set"
  foreach ($line in $environmentLines) {
    $separator = $line.IndexOf("=")
    if ($separator -gt 0) {
      $name = $line.Substring(0, $separator)
      $value = $line.Substring($separator + 1)
      [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
  }
}

$env:npm_config_cache = Join-Path $PSScriptRoot "..\..\.npm-cache"
Write-Output "黑马记账开发环境已就绪。"
