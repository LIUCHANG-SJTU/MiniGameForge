---
name: game-performance
description: >
  性能预算与优化：渲染开销、对象生命周期、内存、包体、加载。用于战斗粒子/实体
  数量增长后帧率下降、内存增长、或构建包体超标时。CatGuard 当前性能余量大，
  未经测量禁止提前优化。
---

# 性能（CatGuard）

## 预算与测量基线（V0.3 实测）

| 指标 | 预算 | V0.3 基线（Chromium 159 headless，390×844） |
| --- | --- | --- |
| 战斗帧率 | ≥ 55fps | 60fps |
| JS 堆 | ≤ 50MB | 10MB |
| 波内 fx 实体 | ≤ 80 | 通常 < 30 |
| HTML 单文件 | ≤ 120KB | 约 60KB |
| laya-douyin 首包（除引擎库） | 平台限额内 | 构建后记录 |

测量工具：`tools/audit_screens.py`（fps 探针 + heap）。每次渲染层改动后重跑对比。

## 纪律

1. **先测量后优化**：没有 fps/heap 数据支持的"优化"不许合入。
2. **fx 有硬上限**：HTML 版 fx 队列 80 条（超出截断），core fx 缓冲 120 条；
   LayaAir session.effects 80 条。新增特效类型必须登记到对应上限机制内。
3. **粒度预算**：单个事件的粒子 ≤ 12 个；Boss 击杀 ≤ 20 个。
4. **对象复用**：HTML 版 fx 用数组过滤而非频繁 splice；槽位 DOM 用
   dataset.content 缓存避免重排。新增同类内容沿用该模式。
5. **包体**：引擎库（laya.core.js 等）不压缩、不修改、原样分发并附带 LICENSE；
   游戏代码构建产物保持 minify（esbuild 默认）。
6. LayaAir FPS 上限 30（runtime.ts 设定），适配低端机；如需提高先看真机数据。

## 排查顺序

帧率问题：fx 数量 → draw 调用次数（Laya graphics.clear+重画全部）→ 文本绘制
次数 → 阴影/大圆弧。每一步用 measurement 验证收益，无效就回退。

方法参考：awesome-gamedev-agent-skills `performance-optimization`
（e76df68，Apache-2.0）。
