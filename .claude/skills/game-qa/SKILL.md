---
name: game-qa
description: >
  CatGuard 自动化测试与质量验收：单元测试（node --test）、类型检查、浏览器
  冒烟测试（Playwright）、数值模拟验证、测试证据留存。用于功能完成后的回归
  验证、新功能补测试、或怀疑"测试结果是否真实"时。
---

# CatGuard 测试与质量验收

## 测试矩阵

| 层 | 命令 | 覆盖 |
| --- | --- | --- |
| 类型 | `npm run typecheck` | TypeScript 全量 |
| 规则/平台单测 | `npm test`（node --test） | `src/game/core.ts`、`src/platform/`、存档校验 |
| 数值模拟 | `npm run simulate` | 三图通关率、广告幂等 |
| 浏览器冒烟 | `CHROMIUM_PATH=… python tests/browser_smoke.py` | HTML 版真实渲染与交互 |
| 平台浏览器 QA | `CHROMIUM_PATH=… python tests/platform_browser.py` | 抖音接口适配层 |

## 铁律

1. **历史测试日志 ≠ 当前测试结果。** 每次验收都在当前环境重新执行，
   证据落 `docs/`（带日期与命令输出）。
2. **禁止伪造。** 测试失败就报告失败与原因；环境跑不了就记录阻塞，
   不用"应该能过"替代实际输出。
3. 修复 bug 先写失败测试再修，修完该测试必须通过且旧行为不回归。

## 新功能测试要求

- 核心规则改动 → `src/game/` 单测覆盖新分支（合成边界、技能触发、存档
  兼容）。
- 平台接口改动 → `tests/platform.test.js` 覆盖成功/取消/失败/重复回调。
- UI 改动 → 至少一轮浏览器冒烟 + 截图证据。

## 存档兼容

- 新版本必须能读旧版本存档（V0.1 → 当前），带 schema 校验与降级策略。
- 测试覆盖：缺字段、损坏 JSON、跨版本字段改名。

## 广告奖励幂等（QA 侧）

对 Mock 广告适配器逐一验证：完成发奖一次、取消不发、失败不发、重复
completed 回调只发一次、前台后台切换不重复。无真实广告权限时一律用
明确标记的 Mock，Mock 代码路径不得伪装成真实 SDK 调用。

## 验收输出

测试报告包含：执行的精确命令、通过/失败数量、失败详情、环境（Node/
浏览器版本）、证据文件路径。CHANGELOG 引用该报告。
