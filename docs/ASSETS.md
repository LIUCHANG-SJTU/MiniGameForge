# CatGuard 资源与依赖许可

| 项目 | 来源 | 交付位置 |
| --- | --- | --- |
| 角色、敌人、地形、图标及战斗特效 | 项目原创程序绘制 | `src/client/view.ts`、原 HTML 试玩的 `src/ui.js` |
| 按键、合成、胜利与失败音效 | 项目从正弦波合成 | `platform/audio.js`、构建目录 `audio/` |
| 字体 | 渲染环境系统字体 | 项目包不分发字体文件 |
| LayaAir 3.3.13 Core、WebGL 2D、ByteDance adapter | 官方 release，MIT | 客户端的 `libs/`，授权原文 `LAYAAIR_LICENSE.txt` |
| esbuild 0.25.12、TypeScript 5.9.3 | npm 官方包；esbuild MIT，TypeScript Apache-2.0 | 仅构建依赖，由 `package-lock.json` 锁定 |
| 试玩与验收截图 | 高清运行截图 | 交付包 `QA_Evidence/` |

外部竞品截图、角色、源代码、音效和地图均未引入产品包。两个 GitHub 参考仓库用于研读方法，未复制仓库代码或素材。项目自有内容随源码交付，发行主体在商用前应完成名称和权属确认。

[LayaAir 3.3.13 授权](https://github.com/layabox/LayaAir/blob/v3.3.13/LICENSE) · [esbuild 授权](https://github.com/evanw/esbuild/blob/v0.25.12/LICENSE.md) · [TypeScript 授权](https://github.com/microsoft/TypeScript/blob/v5.9.3/LICENSE.txt)
