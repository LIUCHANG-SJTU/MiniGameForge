# Skills 方法溯源与验证记录

更新：2026-12-04（V0.3 迭代中，develop 分支）

## 来源与许可

| 来源 | 版本 | 许可 | 用法 |
| --- | --- | --- | --- |
| `gamedev-skills/awesome-gamedev-agent-skills` | commit `e76df68` | Apache-2.0 | 只吸收方法论：game-feel 分级反馈、tower-defense 波次曲线与经济杠杆、create-game-assets 视觉目标流程、game-ui-ux / input-systems / performance-optimization 方法 |
| `Donchitos/Claude-Code-Game-Studios` | commit `abc0de7` | 见其仓库 | 工作室分工、QA 与 playtest 工作流参考 |
| CatGuard V0.2 自带两个 Skill | `4a11f29` | 自有 | 升级并入 `.claude/skills/` |

参考仓库本地路径（只读）：`~/projects/gamedev-references/`。
不直接安装第三方 Skills/Hooks，不修改全局 Claude 配置；引擎相关内容
（Godot/Unity 等）不适用本项目。Apache-2.0 的"吸收方法"为思想复用而非代码
复制，若未来直接复制其代码，须按许可证要求保留其版权与许可声明。

## 12 个 Skill 与任务验证状态

**结构检查 ≠ 能力验证。** 任务验证 = 用该 Skill 完成一次真实研发任务且产出
达到 Skill 定义的验收标准。

| Skill | 结构 | 任务验证记录 |
| --- | --- | --- |
| studio-sprint | ✅ | ✅ 2026-12-04 V0.3 迭代按 Phase 0-4 执行（commit 71a6a96 起） |
| game-qa | ✅ | ✅ 2026-12-04 基线复现（18→21 项测试）+ 新功能补测试（fx/构成 3 项）；发现并修复测试自身时序缺陷 1 处 |
| game-balance | ✅ | ✅ 2026-12-04 发现 V0.2 难度问题（随机策略 95-100% 通关），7 策略 + 独立验证种子调参 2 轮，产出 docs/balance-v03-report.md |
| game-feel | ✅ | ✅ 2026-12-04 用于伤害数字/爆点/Boss 横幅设计（commit 4dda98a）；确定性硬边界已由钉子测试保障；顿帧条目已按 CatGuard 固定步长架构修正 |
| game-art-direction | ✅ | 🔶 部分验证：配色/敌人视觉规范已在 V0.3 落地并截图对比（4dda98a、a58f660），眯眼测试尚未系统执行 |
| mobile-game-ui | ✅ | 🔶 部分验证：三视口审计工具化（tools/audit_screens.py）+ 预告条/横幅落地；360×640 顶部裁切已修（brand 隐藏） |
| game-performance | ✅ | 🔶 部分验证：预算表已建立并记录 V0.3 基线（60fps/10MB）；未经测量的优化尚未出现（符合纪律） |
| iaa-analytics | ✅ | ⬜ 未验证（真实广告与流量数据不存在，属预期阻塞） |
| douyin-release | ✅ | 🔶 部分验证：LayaAir 3.3.13 构建链路实测打通（含官方 libs + MIT LICENSE）；开发者工具与真机未验证（需用户安装工具） |
| game-teardown | ✅ | ⬜ 未验证（未做正式竞品拆解） |
| game-design | ✅ | 🔶 部分验证：波次预告、难度光谱设计通过数值验证；角色差异化设计未迭代 |
| playtest-research | ✅ | ⬜ 未验证（无真人试玩，属预期阻塞） |

## 遗留验证计划

1. game-teardown：完成一份真实竞品拆解（docs/teardowns/）。
2. playtest-research：组织 3-5 人真人试玩（需用户协调人）。
3. mobile-game-ui / game-art-direction：下一轮 UI 改版中按各自验收清单完整执行。
4. douyin-release：用户安装抖音开发者工具后走验收阶梯 2-3。
