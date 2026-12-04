---
name: mobile-game-ui
description: >
  竖屏手游 UI：信息层级、安全区、触控目标、三视口适配（360×640/390×844/430×932）、
  单手操作。用于修改 HTML 版或 LayaAir 版界面布局、新增 UI 元素、或排查小屏
  适配问题时。不负责视觉风格（game-art-direction）和反馈动画（game-feel）。
---

# 竖屏手游 UI（CatGuard）

## 硬约束

1. **触控目标 ≥ 40×40 逻辑像素**，主要操作（召唤/开始/暂停）≥ 44px 高。
2. **三视口必测**：360×640 / 390×844 / 430×932（is_mobile + has_touch），另加桌面
   1280 观察布局居中。360×640 是下限，任何元素溢出或被裁切即失败。
3. **安全区**：顶部状态与底部按钮避开 `env(safe-area-inset-*)`；LayaAir 版用
   `viewport()` 的 safeArea 折算。
4. **单手可达**：高频操作（召唤、开始防守、合成）集中在屏幕下半部。
5. 信息层级：生命/金币/波次在最上方一屏内；教学提示与下一波预告紧邻战场。

## UI 挂载约定

- HTML 版：DOM 承载可交互槽位（field/bench）与弹窗，Canvas 只画战场。
  元素 id 是 Playwright 测试锚点（#b0 #f3 #summon #action…），**改 id 必须同步改
  tests/browser_smoke.py 与 tools/audit_screens.py**。
- LayaAir 版：全部由 view.ts 用 Surface 原语绘制，触控命中区在 hits 数组注册。
  两版 UI 改动必须同步（Task 6 双端一致性），不允许只改 HTML。
- 弹窗遮罩期间必须阻断底层触控（HTML: overlay hidden 机制；Laya: panel 状态）。

## 布局红线

1. 反馈层（伤害数字、横幅、toast）不得遮挡可交互区域；横幅出现在屏高 26% 处。
2. 空位提示用低调的猫爪印占位，不用大号 "+" 或调试感文字。
3. 文字精简：按钮两行以内，说明一句话；规则长文进图鉴弹窗。
4. `prefers-reduced-motion` 与「减少特效」设置同时生效时，UI 动画全部关闭但
   功能完整。

## 验收

`python3 tools/audit_screens.py <outdir>` 生成三视口 + 桌面截图；人工检查：
无溢出、无遮挡、按钮可达、预告可见。截图存 docs/audit/ 作为版本对比证据。

方法参考：awesome-gamedev-agent-skills `game-ui-ux`、`input-systems`
（e76df68，Apache-2.0，只吸收方法）。
