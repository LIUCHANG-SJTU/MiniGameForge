# MiniGameForge · CatGuard（猫猫守卫战）

商业化抖音小游戏工作室。第一款产品：CatGuard，竖屏二合塔防，IAA 广告变现。
GitHub：`LIUCHANG-SJTU/MiniGameForge`（private）。

## 当前版本

- `main` 分支：`v0.2.0`（tag）。日常开发在 `develop` 分支。
- V0.1（`v0.1.0`）为基线，不得覆盖历史 tag 或强制推送。

## 常用命令

```bash
npm ci                # 安装依赖（esbuild + typescript）
npm run typecheck     # tsc --noEmit
npm test              # 构建 + node --test tests/*.test.js
npm run simulate      # 数值模拟 → docs/balance-results.json
npm run build:laya    # LayaAir 构建需官方引擎 ZIP 路径
```

- 离线试玩：浏览器直接打开 `index.html`（HTML 版是快速试玩/回归工具，不是交付形态）。
- 浏览器 QA：`CHROMIUM_PATH=… python tests/browser_smoke.py`（见 tests/）。

## 目录

- `src/game/` TypeScript 规则与数值配置（模拟核心，改动须同步 simulations/ 与 tests/）
- `src/client/` 平台无关的画面、触控、流程
- `src/platform/` 抖音存储/广告/埋点适配（无真实权限时用显式 Mock）
- `platform/laya/` LayaAir 3.3.13 渲染与抖音入口；`platform/douyin/` Canvas QA 包
- `simulations/` 固定种子数值模拟；`production/iaa.js` IAA 收入情景
- `docs/` 设计、QA 证据、抖音状态、许可

## 项目级 Skills（.claude/skills/）

| Skill | 用途 |
| --- | --- |
| studio-sprint | 版本迭代总控、分支纪律、Phase 0-4 流程 |
| game-design | 玩法设计：角色、技能、关卡、引导 |
| game-balance | 数值模拟、难度曲线、种子纪律 |
| game-feel | 手感反馈（不改模拟结果，确定性硬边界） |
| game-qa | 测试矩阵、验收纪律、存档兼容 |
| game-art-direction | 原创美术规范与素材一致性 |
| mobile-game-ui | 竖屏 UI、三视口、触控 |
| game-performance | 性能预算与测量纪律 |
| playtest-research | 真人试玩研究与行为观察 |
| iaa-analytics | 广告合规、埋点、变现分析 |
| douyin-release | 平台适配、验收阶梯、提审 |
| game-teardown | 竞品拆解方法 |

结构检查：`python3 tools/check_skills.py`

## 硬性纪律

1. **测试结果必须真实。** 历史日志不算当前结果；跑不了就记录阻塞，禁止伪造。
2. 生产发布、付费、公开仓库、真实广告配置、外部上传必须先获得用户授权。
3. 核心规则改动必须带测试与模拟验证；表现层改动不得影响 `src/game/core.ts` 模拟结果。
4. 新版本必须兼容读旧存档。
5. commit 到 `develop`；验收通过才合并 `main` 并打 tag。

## 方法来源（只读参考）

`~/projects/gamedev-references/`：
`awesome-gamedev-agent-skills` @ e76df68（Apache-2.0）、`Claude-Code-Game-Studios` @ abc0de7。
只吸收方法，不直接安装其 Skills/Hooks，不修改全局配置。详见 docs/skill-methods.md。
