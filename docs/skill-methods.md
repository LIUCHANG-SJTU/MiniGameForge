# Skills 方法溯源与验证记录

更新：2026-12-04（V0.2 基线上，develop 分支）

## 来源

| 来源 | 版本 | 许可 | 用法 |
| --- | --- | --- | --- |
| `gamedev-skills/awesome-gamedev-agent-skills` | commit `e76df68` | Apache-2.0 | 只吸收方法论（game-feel 分级反馈、tower-defense 波次曲线与经济杠杆） |
| `Donchitos/Claude-Code-Game-Studios` | commit `abc0de7` | 见其仓库 | 工作室分工与流程参考 |
| CatGuard V0.2 自带 `skills/game-teardown`、`skills/iaa-analytics` | `4a11f29` | 自有 | 升级并入 `.claude/skills/` 对应 Skill |

参考仓库本地路径（只读）：`~/projects/gamedev-references/`。
不直接安装第三方 Skills/Hooks，不修改全局 Claude 配置；引擎相关内容
（Godot/Unity 等）不适用本项目，LayaAir/抖音部分为自研。

## 8 个 Skill 与验证状态

| Skill | 结构检查 | 任务验证 |
| --- | --- | --- |
| studio-sprint | ✅ 待跑 | 未验证（将随 V0.3 迭代首次使用） |
| game-teardown | ✅ 待跑 | 未验证 |
| game-design | ✅ 待跑 | 未验证 |
| game-balance | ✅ 待跑 | 未验证 |
| game-feel | ✅ 待跑 | 未验证 |
| game-qa | ✅ 待跑 | 未验证 |
| iaa-analytics | ✅ 待跑 | 未验证 |
| douyin-release | ✅ 待跑 | 未验证 |

**静态结构检查不等于能力验证。** 每个 Skill 的任务验证 = 用它完成一次
真实研发任务且产出达到该 Skill 定义的验收标准。验证完成后在本表记录：
日期、任务、结果。

## 验证计划（V0.3 迭代中完成）

1. game-qa：复现 V0.2 的 18 项测试与 1152 局模拟（Phase 0 即执行）。
2. game-feel：用于合成反馈改造，肉眼+无头双验收。
3. game-balance：用于任一数值调参，含独立验证种子。
4. game-teardown：完成一份真实竞品拆解报告（docs/teardowns/）。
5. douyin-release：开发者工具导入验收（需用户安装抖音开发者工具）。
