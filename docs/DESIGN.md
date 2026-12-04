# CatGuard 一页玩法简报

**假设**　玩家先看到合成升级，再看到阵容在三路自动生效，能理解怎样改进下一波。首轮人工试玩记录首次合成、首次布阵、首次开战的时间和卡点。

**核心循环**　准备 → 从候补中合成或布阵 → 开战 → 获得金币 → 调整下一波。首波教学用两只发亮的橘猫；升到二级后把它拖进空战位。关卡第 5、10 波有首领。第一版重点验证相邻布偶猫增益、蓝猫减速和奶牛猫群攻是否带来可理解的决策。

**平台与商业目标**　抖音竖屏小游戏，以 IAA 为唯一商业模式。会议提出首月广告收入 200 元作为基础目标，1,000 元作为进阶目标。两者均按广告结算收入记账，投流支出另计。10 至 20 人首轮试玩仍待组织。

| 参考 | 本项目采用 | 使用时机 |
| --- | --- | --- |
| awesome-gamedev-agent-skills | `tower-defense` 的固定路线、组合与经济平衡，`game-feel` 的简短反馈，`performance-optimization` 的设备测量思路 | 玩法迭代、难度和帧率调优 |
| Claude-Code-Game-Studios | 一页 brief、可玩构建、脚本化交互验收和按功能标记完成度 | 每版交付 |
| LayaAir 3.3.13 | 2D WebGL 客户端和字节官方适配库 | 抖音端构建 |
| 图中 Godot MCP、PixelFX 和 Effekseer | 保留为后续引擎或专项特效评估候选 | 当前采用原创二维程序绘制，若转 Godot 或扩充粒子规格再评估 |

阅读仓库文档后按项目需要采用方法。V0.2 继续维护已有 TypeScript/LayaAir 代码与测试，构建过程仅依赖已锁定的工具包和指定版本的 LayaAir 官方库。

[awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) · [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) · [LayaAir 抖音发布文档](https://layaair.com/3.3/doc/released/miniGame/byteDance/readme.html)

## 首轮人工试玩

用打开游戏后 30 秒内完成「合成一次、部署一次、开战」作为上手观察目标。试玩时先不给口头提示。记录起手耗时、误触位置、漏怪原因、失败后是否愿意重开，并询问猫咪和敌人的技能是否容易辨认。试玩结束后再讨论广告，因此能够比较玩家对核心玩法的原始反应。
