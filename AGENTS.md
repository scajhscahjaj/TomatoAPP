# 番茄记账项目规则

## 固定工作目录

- 本项目的唯一根目录是 `E:\Agent\VibeCoding\番茄记账APP`。
- 每次执行项目命令前先运行 `git rev-parse --show-toplevel` 核对根目录。
- 禁止把 `hjy-community`、`hejiayun_ui` 或合家云项目当作本项目。
- 子代理必须收到绝对项目路径；子代理返回后要检查实际修改和命令工作目录。

## Git 质量门禁

- 不得使用 `git commit --no-verify` 或 `git push --no-verify` 绕过质量门禁。
- 用户在 Codex 中要求存档时，优先使用 `gitcommit-agent`。
- 该项目当前处于 `advisory` 观察模式；切换为 `enforce` 前必须先验证测试、类型检查、构建、安全和注释结果。
- 质量通过标记必须绑定当前暂存代码的 `baseHead` 与 `tree`；不得手写伪造通过结论。
- 不生成安装包，除非用户明确要求。
