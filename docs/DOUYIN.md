# 抖音小游戏验收与提审

## 内测包

使用 `LayaAir_Douyin/` 或重建后的 `dist/laya-douyin/`。入口是 `game.js`，工程配置为 `game.json` 和 `project.config.json`，游戏运行时代码由 TypeScript 打包。LayaAir 3.3.13 的 Core、WebGL2D 和官方字节平台适配器随包提供。解压后在抖音开发者工具创建或导入小游戏项目并关联已授权的 AppID。当前项目配置未填 AppID。

| 验收项 | 当前状态 |
| --- | --- |
| 引擎构建及本地浏览器启动 | 已完成 |
| 抖音入口加载并启动官方适配器 | 浏览器上使用模拟抖音 API 验证 |
| 抖音开发者工具导入、扫码及 iOS / Android 真机 | 待平台项目账号与开发者工具 |
| 激励视频适配及异常规则 | 单元测试和 mock 交互已覆盖 |
| 正式广告位、广告填充、结算 | 待流量主权限、真实广告位与真机验证 |
| 生产统计 | 可配置，当前关闭，待后台事件注册和扫码验证 |
| 主体资质、作品备案与版本审核 | 待发行主体通过平台后台提交 |
| 正式上线、获客和首月回收 | 待审批和用户授权 |

## 真机与上线顺序

1. 用开发者工具导入构建目录，核对 AppID、按钮避让、横竖屏、首帧、低端机连续三局、声音、后台恢复和不看广告的免费路径。
2. 将 `platform/douyin/ad-config.ts` 中的 `adConfig` 配置为 `{ mode: 'real', adUnitId: '授权广告位 ID' }` 后重新构建。也可使用 `disabled` 完成无广告测试。单局内测试正常观看、提前关闭、无填充、真实 SDK 错误、切后台、同波重复点击和失败复活。
3. 在开发者后台添加 `catguard_event` 事件。字段 `action`、`detail` 为字符串，`stage`、`wave` 为数值。设置 `enablePlatformAnalytics` 后重新构建，用已上传的平台测试版触发和核对。模拟广告事件只写本机。
4. 完成作品备案、资质和版本材料。检查所用名称、隐私说明、广告体验与平台后台实际要求。正式上传、审核、发布和投放由授权账号执行。

[抖音小游戏开发指南](https://partner.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/dev-guide/bytedance-mini-game) · [激励视频](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/ad/incentive-ads) · [自定义事件](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/about-data/advanced-analysis/events) · [备案申报](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/game-filing-application-works)

## 数据验收

本机最多保留 500 条最近测试事件。核心事件包括 `session_start`、`merge`、`deploy`、`wave_start`、`wave_end`、`ad_request`、`ad_shown`、`ad_completed`、`ad_cancelled`、`ad_unavailable`、`ad_grant`。广告事件的 `detail` 使用「模式:位置」格式。正式有效展示与结算收入以流量主后台为准。

```bash
node production/iaa.js scenario 200 2 30 200
node production/iaa.js settled daily-data.json
```

`daily-data.json` 为数组，单日一行，每行包含 `date`、`userDays`（当日 DAU）、`impressions`（后台有效展示）、`revenueYuan`（结算收入）和 `spendYuan`（获客支出）。跨日相加是用户日。用户级留存和投放归因从平台数据读取。汇总收入除以总获客支出属于混合比率。
