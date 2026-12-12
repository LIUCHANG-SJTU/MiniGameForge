# 猫猫守卫战 · CatGuard V0.3

原创竖屏二合塔防。合成同类同级猫咪，在三条路线布阵，守完每张地图的 10 波敌人。三张地图共 30 波，五种猫咪各三级。击败首领和释放敌人会影响金币与家园生命，布偶猫可以为相邻队友提供攻击增益。

## 试玩与构建

- **离线试玩**：用 Chrome 或 Edge 打开 `index.html`。用于快速试玩和键盘操作。
- **LayaAir 试玩**：构建后通过本地静态服务器打开 `dist/laya-preview/index.html`。采用真实 LayaAir 3.3.13 引擎。
- **抖音开发者工具项目**：导入 `dist/laya-douyin/`。这个目录含小游戏入口、官方 LayaAir 字节适配库和本地音效。AppID、真实广告、官方工具和真机验收状态见[提审清单](docs/DOUYIN.md)。
- **平台接口 QA**：`dist/douyin-qa/` 是直连抖音 Canvas 接口的调试包，用于定位平台和引擎之间的差异。

```bash
npm ci
npm run typecheck
npm test
npm run simulate -- docs/balance-results.json
npm run build:laya -- /path/to/layaair-release
```

LayaAir 构建以 [LayaAir 3.3.13 官方引擎库 ZIP](https://github.com/layabox/LayaAir/releases/tag/v3.3.13) 为输入。解压到一个目录，并将该标签下的 [LICENSE](https://github.com/layabox/LayaAir/blob/v3.3.13/LICENSE) 放在同一目录。交付包已包含构建产物，打开试玩或向抖音开发者工具导入时可直接使用对应目录。Node.js 22 或更新版本用于重建。

```bash
# 安装 Python Playwright 并准备可运行的 Chromium 后执行
CHROMIUM_PATH=/path/to/chromium python tests/browser_smoke.py
CHROMIUM_PATH=/path/to/chromium python tests/platform_browser.py
```

## 项目内容

| 位置 | 内容 |
| --- | --- |
| `src/game/` | TypeScript 规则、数值配置、存档校验 |
| `src/client/` | 平台无关的画面、触控、流程与存档 |
| `src/platform/` | 抖音存储、可选激励视频、声音及统计适配 |
| `platform/laya/` | LayaAir 渲染、构建与抖音入口 |
| `platform/douyin/` | Canvas QA、广告及数据开关 |
| `simulations/` | 固定种子、三类玩法策略与逐波数值报告 |
| `production/iaa.js` | IAA 收入情景与后台结算复算 |
| `skills/` | 项目已有的拆解和 IAA 方法 |
| `docs/` | 玩法简报、测试证据、许可和提审状态 |

V0.1（`v0.1.0`）与 V0.2（`v0.2.0`）由 Git 标签保留，新版本继续读取其已有存档。V0.3 数值与表现层变更见 [数值报告](docs/balance-v03-report.md)。[设计与开源选型](docs/DESIGN.md) · [V0.2 验收](docs/QA-V02.md) · [Skills 验证记录](docs/skill-methods.md) · [变更日志](CHANGELOG.md) · [资源许可](docs/ASSETS.md)
