<p align="center">
  <img src="app/public/logo.svg" width="96" alt="番茄记账 Logo" />
</p>

<h1 align="center">番茄记账</h1>

<p align="center">
  一款专注于人民币支出的轻量、离线、本地优先 Windows 桌面记账应用。
</p>

<p align="center">
  <strong>当前版本：0.1.1</strong> · Windows 10/11 64 位
</p>

番茄记账帮你快速记下每一笔花销，通过“一级大类 + 二级小类”整理支出，并用月度统计看清钱花在了哪里。应用无需注册账号，账本默认只保存在当前电脑上。

## 下载安装

推荐下载 EXE 安装版：

- [番茄记账 0.1.1 Windows 安装版（EXE）](release/Windows/番茄记账_0.1.1_Windows_x64_安装版.exe)
- [番茄记账 0.1.1 Windows 安装包（MSI）](release/Windows/番茄记账_0.1.1_Windows_x64.msi)
- [SHA-256 校验值](release/Windows/SHA256SUMS-番茄记账-0.1.1.txt)

双击 EXE 后按照安装向导完成安装。当前安装包尚未购买商业代码签名，Windows SmartScreen 可能提示“未知发布者”。请确认安装包来自本仓库后再继续安装。

如果下载的是 MSI，可以双击安装，也可以在 PowerShell 中运行：

```powershell
msiexec /i "番茄记账_0.1.1_Windows_x64.msi"
```

## 核心功能

### 快速记账

- 记录人民币支出金额、日期、时间和备注
- 每笔支出必须选择一级大类和二级小类
- 支持新增、编辑和删除账目
- 首页显示本月支出、今日支出、平均支出和最近记录

### 两级分类

- 内置 71 个受保护的一级、二级默认分类
- 预置分类不能改名或删除，避免误操作
- 可以新增自己的一级、二级分类
- 可以修改或删除自己创建的分类
- 正在被账目使用的分类会被保护，不能直接删除

### 查询与统计

- 按月切换账目和统计数据
- 按一级分类、二级分类查看支出构成
- 按分类或关键词搜索账目
- 查看月度总额、分类占比和分类明细

### 导出与备份

- 导出 CSV，可用 Excel、WPS 等表格软件打开
- 导出 JSON 完整备份，包含账目和自定义分类
- 从完整备份恢复账本
- 恢复前会提示覆盖风险

### 轻松一下

- 内置独立的贪吃蛇小游戏，不影响记账主流程
- 支持方向键或 WASD 控制、空格或 P 暂停、重新开始
- 根据吃到的番茄数量逐步提升速度
- 最高分保存在本机；游戏不读取或修改账本数据

## 页面概览

| 页面 | 主要用途 |
| --- | --- |
| 首页 | 查看本月概况、最近账目并快速记一笔 |
| 明细 | 浏览、搜索、筛选、编辑和删除账目 |
| 统计 | 查看一级、二级分类的月度支出构成 |
| 小游戏 | 玩一局番茄贪吃蛇，最高分保存在本机 |
| 设置 | 管理分类、导出 CSV、备份与恢复账本 |

## 技术栈

| 层级 | 技术 | 作用 |
| --- | --- | --- |
| 桌面容器 | Tauri 2 | 构建轻量 Windows 桌面应用，连接前端与本地系统 |
| 前端界面 | React 19 + TypeScript | 构建记账表单、明细、统计和设置页面 |
| 构建工具 | Vite 8 | 开发服务器和生产资源构建 |
| 本地后端 | Rust | 处理数据库、文件选择和系统级操作 |
| 数据库 | SQLite + rusqlite | 在本机可靠保存账目和分类 |
| 数据交换 | serde + JSON | 实现完整账本备份与恢复 |

项目采用前后端分离结构：React 负责界面展示，Rust 负责本地数据与系统能力，SQLite 负责持久化保存。

## 数据与隐私

番茄记账不需要账号，不上传账目，不接入广告、行为统计或第三方追踪服务。

Windows 数据默认保存在：

```text
C:\Users\<你的用户名>\AppData\Roaming\com.fanqie.ledger
```

应用设置页会显示当前电脑上的准确路径。首次启动“番茄记账”时，程序会自动迁移旧版账本，并保留旧文件作为回退备份。

建议定期使用设置页中的“导出完整备份”。日常使用不要手动移动或修改 SQLite 数据库文件，否则可能导致账本损坏。

## 使用建议

1. 第一次使用时先浏览预置分类，确认是否覆盖自己的日常支出。
2. 如果有特殊消费类型，可以在“设置 → 分类管理”中新增一级和二级分类。
3. 消费后尽快记一笔，日期默认当天，减少漏记。
4. 每周或每月查看统计，检查主要支出类别。
5. 每月至少导出一次完整备份，并把备份文件保存在其他磁盘或云盘。

## 本地开发

### 环境要求

- Windows 10/11 64 位
- Node.js 与 npm
- Rust 与 Cargo
- Microsoft C++ Build Tools
- Microsoft Edge WebView2 Runtime

### 启动开发环境

```powershell
cd app
npm install
npm run tauri dev
```

在当前开发电脑上，也可以通过项目脚本加载已经安装到 E 盘的工具：

```powershell
cd app
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ". '.\scripts\dev-env.ps1'; & 'E:\java\Node.js\npm.cmd' run tauri dev"
```

### 检查与构建

检查 TypeScript：

```powershell
cd app
npm run check
```

构建前端：

```powershell
cd app
npm run build
```

运行前端单元测试：

```powershell
cd app
npm test
```

开发时监听文件变化并自动重跑测试：

```powershell
cd app
npm run test:watch
```

运行 Rust 数据层测试：

```powershell
cd app
cargo test --manifest-path .\src-tauri\Cargo.toml
```

### Git 提交质量门禁

项目使用 Git 原生 `pre-commit` 和 `pre-push` Hook。Hook 不会直接运行 AI，而是核对
`tester` 与 `quality-engineer` 针对同一份暂存代码生成的通过标记。代码在检查后发生变化时，
旧标记会立即失效。

首次安装或重新配置本机 Hook：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\quality-gate\Install-GitHooks.ps1
```

运行门禁脚本自测：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\quality-gate\tests\Run-GateTests.ps1
```

门禁配置位于 `.codex/quality-gate.json`。当前使用 `advisory`（观察）模式，不合格结果会显示
警告但仍允许提交；现有高风险问题修复后改为 `enforce`（强制）模式，缺少标记、测试失败、
高风险质量问题、注释覆盖率不足或代码指纹不一致都会被拒绝。

在 Codex 中执行受门禁保护的存档时，直接说“让 gitcommit-agent 存档”即可。它会并行调用
`tester` 和 `quality-engineer`，核验标记后再使用 `git-save` 提交和推送。自定义 Agent
在会话启动时加载；新安装后需要从番茄记账目录重新打开 Codex。

只有需要生成安装包时才运行：

```powershell
cd app
npm run tauri build
```

## 项目结构

```text
番茄记账APP/
├─ .githooks/               提交与推送质量门禁
├─ .codex/                  项目级质量门禁配置
├─ app/                     React + TypeScript 前端
│  ├─ src/components/      通用界面组件
│  ├─ src/pages/           首页、明细、统计、小游戏、设置页面
│  ├─ src/lib/             前端 API 与格式化工具
│  └─ src-tauri/           Rust 桌面端与 SQLite 数据层
├─ scripts/quality-gate/    门禁测试、标记和验证脚本
├─ release/Windows/        Windows 安装包与校验文件
├─ Codex.md                产品需求、协作规则和技术决策记录
└─ README.md               项目说明
```

## 当前限制

- 当前只支持 Windows 10/11 64 位
- 目前只记录支出，不包含收入、预算和账户余额
- 不提供云同步、多设备同步和在线账号
- 安装包暂未配置商业代码签名
- 数据默认只保存在当前电脑，请自行保管完整备份

## 文档与仓库

- GitHub 仓库：[scajhscahjaj/TomatoAPP](https://github.com/scajhscahjaj/TomatoAPP)
- 产品与技术决策：[Codex.md](Codex.md)
- 开发工具脚本：[app/scripts/dev-env.ps1](app/scripts/dev-env.ps1)

---

番茄记账目前处于早期持续完善阶段。提交问题或功能建议前，请先确认问题是否可以稳定复现，并说明使用的 Windows 版本和应用版本。
