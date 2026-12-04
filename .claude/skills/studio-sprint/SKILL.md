---
name: studio-sprint
description: >
  MiniGameForge 工作室总控：规划一个版本迭代（Phase 0-4）、维护 main/develop 分支与
  tag、按真实测试证据 commit。用于开始新版本（如 V0.3）、阶段性验收、或需要决定
  "下一步做什么" 时。不负责具体玩法实现（game-design）或发布（douyin-release）。
---

# 工作室迭代总控

MiniGameForge 是商业化抖音小游戏工作室，CatGuard（猫猫守卫战）是第一款产品。
本 Skill 定义一次版本迭代的完整流程与纪律。

## 分支与版本纪律

- `main`：仅存放通过验收的交付版本，每个交付打 tag（`v0.2.0` 格式）。
- `develop`：日常研发分支。功能完成后 commit + push，验收通过才合并回 `main`。
- 不强制推送，不覆盖历史 tag，不将仓库改为公开（需用户明确授权）。
- commit message 用英文祈使句，描述"做了什么"，末尾附
  `Co-Authored-By: Claude Code <noreply@anthropic.com>`。
- 每个有实际价值的阶段（测试通过、功能可用）就 commit，不攒巨量改动。

## 迭代流程（Phase 0-4）

### Phase 0：基线验收
1. 检查 Git 状态、账号、远程、tag。确认工作在 `develop`。
2. 阅读 CLAUDE.md、README.md、CHANGELOG.md、docs/，了解当前版本状态。
3. `npm ci && npm run typecheck && npm test`，重新执行既有测试。
4. `npm run simulate` 复现数值报告。**旧测试日志不是当前环境的测试结果**，
   必须在本机重新跑通后才能作为基线证据。

### Phase 1：确定本轮最重要的 3 个产品问题
1. 真实运行当前版本（浏览器打开 index.html），用证据（截图、代码走查、模拟
   数据）说明问题，不凭印象。
2. 按影响力排序：好玩 > 理解成本 > 手感 > 美术 > 功能数量。**禁止用堆功能
   代替打磨核心循环。**

### Phase 2：研发实现
- 用 game-design / game-feel / game-balance 各自的 Skill 约束实现质量。
- 改动核心规则必须同步更新 simulations/ 与 tests/。

### Phase 3：验证
- game-qa Skill：回归测试 + 新功能测试。
- game-balance Skill：确定性模拟，区分调参种子与独立验证种子。

### Phase 4：交付
- 更新 CHANGELOG.md、README.md、docs/ 证据。
- 输出可玩 HTML、测试报告、数值报告、遗留问题清单。
- 验收通过后合并 main 并打 tag。

## 纪律红线

1. **测试结果必须真实**。不伪造测试输出、截图、模拟数据。跑不了就写明阻塞。
2. 保留 V0.1/V0.2 基线（tag `v0.1.0`、`v0.2.0`）。
3. 生产发布、付费、公开仓库、真实广告配置、外部上传（Google Drive 等）
   必须先获得用户授权。
4. 遇到环境阻塞：记录原因，继续做其他可执行任务，不空等。

## 环境速查

- Node.js ≥ 22，`npm ci && npm run typecheck && npm test`
- 离线试玩：浏览器打开 `index.html`
- 数值模拟：`npm run simulate`
- GitHub：`LIUCHANG-SJTU/MiniGameForge`（private），gh CLI 已登录
- 参考仓库（只读）：`~/projects/gamedev-references/`
  - `awesome-gamedev-agent-skills` @ e76df68（Apache-2.0，只吸收方法，引擎以本项目为准）
  - `Claude-Code-Game-Studios` @ abc0de7（方法参考）
