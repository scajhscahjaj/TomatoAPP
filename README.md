# 番茄记账

一款使用人民币、两级分类、本地保存的个人支出记录桌面应用。

## 历史安装包

以下为改名前的历史安装包，仅用于保留旧版，不包含“番茄记账”改名：

- 推荐：[黑马记账_0.1.1_Windows_x64_安装版.exe](release/Windows/黑马记账_0.1.1_Windows_x64_安装版.exe)
- 备选：[黑马记账_0.1.1_Windows_x64.msi](release/Windows/黑马记账_0.1.1_Windows_x64.msi)
- [SHA-256 校验值](release/Windows/SHA256SUMS-0.1.1.txt)

推荐双击 `.exe` 安装。当前安装包还没有购买商业代码签名，因此 Windows
可能显示 SmartScreen 提示。请只运行由本项目生成的安装包，并在提示页面中按
Windows 给出的选项确认本次安装。

## 已实现功能

- 人民币支出新增、编辑和删除；
- 一级大类 + 二级小类，共 71 个受保护的默认分类；
- 支持新增、改名和删除用户自己创建的一级、二级分类；
- 正在被账目使用的自定义分类会禁止删除，避免账目分类错乱；
- 首页月度、今日与平均支出；
- 按月查看支出明细；
- 按分类、关键词搜索账目；
- 一级和二级分类统计；
- CSV 导出；
- 完整 JSON 备份和恢复；
- 本地 SQLite 保存，无需账号，核心功能无需联网。

## 数据位置

Windows 数据默认保存在：

```text
C:\Users\<你的用户名>\AppData\Roaming\com.fanqie.ledger
```

设置页面会显示当前电脑的准确路径。首次启动“番茄记账”时，程序会自动复制旧版
`com.blackhorse.ledger` 目录中的账本，并保留旧文件作为回退备份。日常备份请使用
应用中的“导出完整备份”，不要直接编辑数据库文件。

## 项目结构

- `Codex.md`：产品、协作规则与技术决策记录；
- `app/`：Tauri 2 + React + TypeScript 应用源码；
- `app/src-tauri/`：Rust 桌面与 SQLite 数据层；
- `app/scripts/dev-env.ps1`：加载 E 盘开发工具；
- `release/Windows/`：Windows 安装成品。

## 开发与运行

开发工具位于 `E:\BlackHorseDevTools`。在 PowerShell 中运行：

```powershell
cd app
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\dev-env.ps1'; & 'E:\java\Node.js\npm.cmd' run tauri dev"
```

后续功能改动默认直接运行程序查看效果，不生成安装包。

只有在用户明确要求打包时，才运行：

```powershell
cd app
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\dev-env.ps1'; & 'E:\java\Node.js\npm.cmd' run tauri build"
```

## 平台范围

当前项目只交付 Windows 版本，不再制作或验证 macOS 安装包。后续如需增加
macOS 支持，必须先重新评估构建、签名和测试方案，并由用户确认后才能扩大范围。
