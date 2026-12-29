# table / table-ex 联合重构方案

> 修订日期：2026-12-30（依据 `02-design-review.md` 与 `02-design-review-r2.md` 复核修订）
> 范围：`src/components/table/`（`base/`、`column-types/`、`utils.js`、`mappings.js`、`ex/`）
> 基线：`HEAD 111b8e7`
> 状态：待确认执行

## 1. 设计边界与决策记录

### 1.1 收敛级别与目标

- **收敛级别**：`standard`（按 `just-enough` 原则，只修已证实缺陷、已核实结构冗余与必要的共享收敛，不新增未被基线证明必需的框架或抽象）。
- **目标**：
  1. 修复双端已确认的真实缺陷（`autoRowSpan` 级联分段漏切、`tag` 空元素崩溃、`mu-table` 选中重复 emit / 固定列宽不更新、`mappings.js` 原型键安全）。
  2. 消除绘制、滚动、`pointermove` 与 `column-types` 双通道上已静态核实的冗余计算、重复遍历与无效分配，并以 `table-ex-benchmark` 前置基线量化验证。
  3. 在不破坏现有有意分叉、零依赖边界与 `compile` 原始列契约的前提下，收敛 `mu-table` 与 `table-ex` 共用逻辑，降低后续维护成本。
- **非目标**：
  - 不为 `mu-table` 新增 `progress` 列支持。
  - 不统一 `mu-table` 与 `table-ex` 的 `title` 默认开/关协议。
  - 不更改 `computeRowHeights` 参数签名与 `hasArrayValues` 返回字段名。
  - 不重构 `table-ex` 整体分层或 `host` 袋机制。

### 1.2 决策记录

| 状态 | 决策 | 理由 |
|---|---|---|
| `[已决]` | `type.compile` 入参恒为用户原始列（`base` / `ex` 双端均如此） | 复核证实 B2/B3/B4 非现行缺陷；若改为传准备产物会反向制造包装列泄漏 |
| `[已决]` | 保持 `title` 协议与 `cell-item-click` payload 双端有意分叉 | 既有知识库契约，整合不得误抹平 |
| `[已决]` | P1-1 采用方案 A（复用 `isCellButtonHit` + 去冗余 `syncPaintState` + 区域去重逐项 immediate 失效） | 现 `painter` 下 rAF 多区域会合并为整幅重绘且禁止非 immediate 脏区更新 |
| `[已决]` | `P0-8` 保持 P0 优先级 | `tagOption.max` 未受 `MAX_LINES_LIMIT = 10` 钳制，不传时循环内 join 确为无上界 O(m²) |
| `[已决]` | `P0-6` 本轮仅做 `regionsForRows` 行过滤，不做跨 pass 帧级缓存 | 行过滤已消除全表扫描主开销，避免为次要收益引入新帧级缓存状态 |
| `[已决]` | `P1-6` 仅对 `imageCache` 改轻量 LRU + `requestIconImage` 按 `(svg, color)` 缓存；`measureCache` 维持现状 | `measureCache` 改 LRU 会增加最热命中路径的 `delete + set` 成本 |
| `[已决]` | `P1-1` `isCellButtonHit` 在 `onPointerMove` 顶层按 `!hit.isHeader && hit.resizeCol < 0` 求值一次并下传 | `updateCellButtonHover` 受 `hoverMode !== 'none'` 门控而 `applyItemCursor` 不受门控，若放在门控内会令 `hoverMode: 'none'` 下格按钮光标退化为 `default` |
| `[已决]` | `§5.1` 静态元信息仅替换已列明的 6 处，其余 numeric / plainText / 缺省回退判断保留内联 | 避免为未消费的元信息键过度抽象 |
| `[暂缓]` | `painter.invalidateRegions(regions)` 多区域单次 `paint()`（P1-1 方案 B） | 视 `table-ex-benchmark` 实测 `cross` 模式 `pointermove` 耗时再决定 |
| `[暂缓]` | `base/table.scss` 底部阴影统一为 `--mu-shadow-float` | 涉及视觉细微变化，需单独视觉确认 |
| `[暂缓]` | 超大文件拆分（`item-painters.js` / `use-cell-click.js` → `use-cell-edit`） | 仅按需推进，不进前两批 |
| `[待决]` | `number.js` `Intl.NumberFormat` 实例缓存 | 收益取决于多列频繁重编译场景，可在第二批工厂化时按需评估 |

## 2. 边界约束与有意分叉（禁止误改）

| 约束 / 分叉 | 说明 | 依据 |
|---|---|---|
| `title` 协议双端有意分叉 | `table-ex` 未设/`null` 默认开启溢出 tooltip（仅 `title: false` 抑制）；`mu-table` 仍仅对 `truthy` 生效 | `agent-docs/knowledge/project/table-ex-overflow-tooltip-title-protocol.md` |
| `cell-item-click` payload | `table-ex` 含 `recordIndex`，`mu-table` 不含；`column` 须保持用户原始列引用 | `agent-docs/knowledge/project/table-column-types-v2.md` |
| `type.compile` 原始列契约 | 双端构建 `_render` 时 `type.compile` 入参恒为用户原始列（`base/table.vue#internalColumns` L200、`ex/cell-paint/cell-content.js#createColumnRender` L41） | 审核报告 M1 |
| `table/utils.js` 零依赖 | `ex/editing/editor.js` L19 依赖其零依赖定位；涉及 `ensureFn` / `resolveColumnType` 的列准备公共函数不得放入 `utils.js`，须独立文件 | `src/components/table/ex/editing/editor.js` L19 |
| `TYPE_DEFAULT_WIDTHS` 与 `type.width` 分离 | `self-checks/layout.js`（断言在 L196，用例名 L177）精确校验 `TYPE_DEFAULT_WIDTHS` 为 14 条目且不含 `check`/`rec_no`；不要并入 `column-types/*.js` 的 `type.width` | `demo/src/data/table-ex/self-checks/layout.js` L177、L196 |
| `button` 列 DOM 4 色限制 | DOM 通道维持 `BUTTON_COLORS` 4 色传参（防 `MuButton` prop validator warn）；canvas 维持 17 色域 | `src/components/table/column-types/button.js` |
| `progress` 列作用域 | 仅 `table-ex` 支持，未在 `column-types/index.js` 注册 | `src/components/table/ex/cell-paint/cell-content.js` L17 |
| `check` / `img` 条目形态 | 维持双端共享 DOM 形态产物，canvas 侧经 `resolveItemKind` 回退识别 | `agent-docs/knowledge/project/table-column-types-v2.md` |
| `computeRowHeights` 兼容签名 | `self-checks/row-geometry.js` 与 `spans.js` 广泛断言 `hasArrayValues` 字段名并传入既有参数；暂不改名或删参数 | `demo/src/data/table-ex/self-checks/row-geometry.js`、`spans.js` |
| `itemHits` 修剪豁免语义 | `trimItemHits` 豁免只看本帧与可视窗口相交的区域锚行集，不依赖帧内容 | `agent-docs/knowledge/project/table-ex-itemhits-trim-exemptions.md` |
| 绘制与阴影 cap 口径 | 行带、表头与 DOM 阴影条宽度统一 cap 至 `contentRightXOf` | `agent-docs/knowledge/project/table-ex-paint-cap-content-right.md` |

---

## 3. 已确认缺陷清单与非缺陷清理项

### 3.1 已确认缺陷（必须修复）

| # | 模块 | 符号锚点（当前行号） | 根因与影响 | 修复方案 |
|---|---|---|---|---|
| B1 | `table-ex` | `ex/spans/spans-auto.js`：`isCascadeBoundary`（L76）、`advanceSegment`（L105）、`segStartByCol`（L129） | `segStartByCol` 是 `Map<colIndex, row>`，外层按列循环时只保留左列最后一段起点。左列 ≥3 段时右侧列中间分段起点漏切（`self-checks/spans.js` L62-L98 仅测 2 段未暴露） | 改为 `Map<colIndex, Set<row>>`，`isCascadeBoundary` 用 `.has(row)` 判定；补充 3 段级联自检用例 |
| B2 | `column-types` | `column-types/tag.js`：`isValidTag`（L3-L5） | 直接访问 `tag.caption`，数组含 `null`/`undefined` 时抛 `TypeError` | 补判空守卫 `tag != null && tag.caption != null && tag.caption !== ''` |
| B3 | `mu-table` | `base/table.vue`：`onCellClick`（L364-L376，比较行 L367；对比模板 L41） | 使用 `props.selectedRecordKey` 而非 `selectedRecKey.value`。仅受控传 `selectedRecord` 时，点击已选中行会重复 emit `update:selected-record-key` | 改为比较 `selectedRecKey.value`（与模板及 `table-ex` 对齐） |
| B4 | `mu-table` | `base/table.vue`：`onResize`（L317-L336，L332） | 两个问题：① 改变 `fixedLeftColumns` 不改变表格尺寸，ResizeObserver 不触发 `onResize`（N→0 与 N→M 均不重算）；② 无 `th.last-fixed-col` 时未将 `fixedColumnsWidth` 置 `0` | 抽出非节流 `updateFixedColumnsWidth()`（有 `th` 写 `th.offsetLeft + th.offsetWidth`，无 `th` 写 `0`），在 `onResize` 与 `watch(() => props.fixedLeftColumns, updateFixedColumnsWidth, { flush: 'post' })` 中调用（须 `flush: 'post'` 以读取更新后的 DOM `th.last-fixed-col`） |
| B5 | `shared` | `mappings.js`：`mappingsFromOptions`（L6）、`normalizeMappings`（L42） | 两处均使用 `const map = {}`：`'__proto__'` 赋值被静默忽略，且 L58 查表时 `'constructor'`/`'toString'` 等原型属性会误命中 | 两处均改为 `Object.create(null)`（`map.default` 与 `Object.keys/entries` 语义保持不变） |

### 3.2 非缺陷：一致性 / 卫生 / 可选防御性加固

> 复核说明：原版 B2/B3/B4（`link.js`/`tag.js`/`check.js` 包装列泄漏）经源码与脚本双向验证**不成立**——双端 `type.compile` 入参恒为用户原始列，事件 `payload.column` 今日已是原始引用。原版 B8/B9 亦非可观察缺陷。统一移至此节：

| 编号 | 模块 | 符号锚点（当前行号） | 说明与处置 |
|---|---|---|---|
| C1 | `column-types` | `tag.js`（L46/L57/L93）、`check.js`（L24） | 可选防御性加固：`tag.js` 与 `check.js` 当前无 `column._raw ?? column` 守卫（区别于 `list.js` L100、`button.js` L82）。在 `type.compile` 保持传入原始列的前提下不触发问题；顺带纠正 `button.js` L81 与 `list.js` L99 暗示 compile 接收包装列的误导性注释 |
| C2 | `mu-table` | `base/table.vue`：`onBeforeUnmount`（L394-L399） | 卫生清理：补调 `cancelScrolling.cancel()`（`cancelScrolling` 仅写 `scrolling.value` ref，无 DOM 副作用） |
| C3 | `table-ex` | `ex/interaction/hit-test.js`：`contentRightEdgeX`（L16-L22） | 一致性清理：未区分固定列，但在全固定列可横滚下 `colAt` 恒命中列、`beyondCols` 分支不可达；可随下沉共享几何工具时统一按 `contentRightXOf` 口径实现 |

---

## 4. 性能优化清单

> 核验说明：以下各项均已静态核实存在重复循环、重复调用、重复分配或触发链路问题；**收益量级尚属 `UNVERIFIED`**，须在执行前于 `table-ex-benchmark` 页采集基线（见 §7），不得在未实测前假定具体加速倍数。

### 4.1 P0 — 高优先级（结构冗余明确、改动局部）

| # | 符号锚点（当前行号） | 静态核实的问题 | 改进方案与行为约束 |
|---|---|---|---|
| P0-1 | `base/table.vue`：`internalColumns`（L181-L215，L206 写 placeholder）；`base/table-row.vue`（L29） | `col.placeholder ??= props.placeholder` 使切换 `placeholder` 重建全列、重跑所有 `type.compile` 并失效全部 `<table-row>` 的 `cells` computed | 移出 `internalColumns`，经 `provide` 传 `toRef(props, 'placeholder')`；**硬约束**：模板兜底顺序须保持列级优先，写为 `cell.text ?? cell.col.placeholder ?? injectedPlaceholder`（对齐 `table-ex` `cell-painters.js` L220 三级顺序） |
| P0-2 | `column-types/list.js`：`itemArgs`（L120-L123）、`canvasItemOf`（L53）；`tag.js`（L45/L55）；`text.js`（L39/L57）；`icon.js`（L62/L90） | ① `list.js` dots 条目无条件执行 `labels.slice(idx).join('\n\n')`（不受 `showTitle` 门控，双通道均为死计算）；② `ex/cell-paint/cell-content.js` L133 丢弃 `render` 返回的 `title`，`ex/` 内无处读取 `item.title`，故 `dom=false` 构造 `title` 字段无消费者（含 `tag.js` L45 在 `title: true` 时的 dots `map+join`；注：`tag.js` `dom=true` 已由 `showTitle &&` 短路） | `list.js` 仅在 `dom && showTitle` 时计算 dots join；`dom=false` 跳过 `title` 字段构造（`text.js` / `list.js` / `tag.js` L45、L55 / `icon.js`） |
| P0-3 | `column-types/list.js`：`render.count`（L142-L154） | `row-geometry` 估高/精算每次调用都完整分配 `entries`、`labels` 与 `slice` 数组 | 改为无数组计数循环。**硬约束**：`max > 0 && Number.isInteger(max)` 时达上限即 `break`；其余情况须与 `shown = max ? entries.slice(0, max) : entries` 完全同义（`max` 为 falsy 如 `0`/`undefined` 返回全量计数，非正/非整数按 `slice(0, max)` 长度返回） |
| P0-4 | `ex/shared/text-wrap.js`：`wrapLines`（L280） | `if (key && cache.get(key) !== undefined) return cache.get(key)` 每次命中调用两次 `createWrapCache.get`（6 次 Map 操作，含两次 `delete + set`） | 改为 `const cached = cache.get(key); if (cached !== undefined) return cached` |
| P0-5 | `ex/table-paint/painter.js`：`paintColBand`（L88-L118）、`paintCellRegion`（L121-L150）、`paintResizeBand`（L153-L183） | 未横滚且绘制起点列位于固定区右侧时，`x0 >= layout.fixedWidth`，调用 `paintFixedArea` 的全部绘制工作会被外层 `withClip` 裁掉（横滚后或起点在固定列内时 `x0 < fixedWidth`，仍必须重绘固定区） | 仅在 `x0 < layout.fixedWidth` 时调用 `paintFixedArea`（结构合并 `paintClippedPipeline` 拆至第一批 1b） |
| P0-6 | `ex/table-paint/paint-gridlines.js`：`colLineSkipIntervals`（L68-L91） | 每次绘制（含固定列 pass）全量遍历 `spans.regions`，未按可视行窗口过滤 | 改为使用 `regionsForRows(spans, rows.from, rows.to)` 仅处理与当前绘制行区间相交的区域；**本轮不做跨 pass 帧级缓存** |
| P0-7 | `ex/table-paint/paint-body.js`：`paintRowBandBackground`（L68）、`paintBodyRow`（L84）、`paintBodyRowSpans`（L119）、`drawCellClipped` | ① 每行调两次 `geometry.topAt(r)`（变高模式 Fenwick O(log n)）；② `rowBackground` 与行绘制重复求 `recordKeyOf`；③ 内层列循环逐格调 `spanCellKindOf`（2 次嵌套 Map 查询）与 `viewportColX` / `rightInsetOf`；④ 非交互格也分配 `itemRects = []`、闭包并写入 `itemHits` 空数组 | ① 起始算 `y = viewportRowY(layout, start)`，行循环累加 `y += rowHeight`；② 每行按需算一次 `recordKey` 复用；③ 外提 `coveredRow`/`anchorRow` 及可视列 `[colX, rightInset]` 预计算；④ `itemRects` 在首个 `onItemRect` 时懒创建，无条目时不写空数组（仅清旧组或删键） |
| P0-8 | `ex/cell-paint/item-painters.js`：`tagOverflowPlanOf`（L149-L176） | `tagOption.max` 未受 `MAX_LINES_LIMIT = 10` 钳制（`_maxItems` 仅用于 `drawLinkItems`）；循环内每次满足 `prefix + pillWidth <= contentWidth` 都执行 `items.slice(k).map(...).filter(...).join('；')`，为无上界 O(m²) | 循环内只记录 `shown = k` 等数值，循环结束后对最终 `plan.shown` 生成一次 `title`（保持 P0） |

### 4.2 P1 — 交互与大表场景

| # | 符号锚点（当前行号） | 静态核实的问题 | 改进方案与行为约束 |
|---|---|---|---|
| P1-1 | `ex/composables/use-pointer.js`：`updateHover`（L149）、`updateHoverItem`、`updateCellButtonHover`（L205-L214）、`applyItemCursor`（L240-L255）；`use-paint-state.js`：`invalidate`（L116-L118） | `updateHover` 内多余一次 `syncPaintState()`；单次 `pointermove` 内多处 updater 可分别发起同步 `invalidate`（`immediate: true`，现 painter 下 rAF 多区域会合并为整幅重绘）；`applyItemCursor` 与 `updateCellButtonHover` 重复调用 `isCellButtonHit` | **方案 A（本轮采用）**：在 `onPointerMove` 顶层按 `!hit.isHeader && hit.resizeCol < 0` 求值一次 `isCellButtonHit` 并下传（`updateCellButtonHover` 仅对自身状态保留 `hoverMode !== 'none'` 门控，`applyItemCursor` 不受门控），去掉 `updateHover` 内冗余 `syncPaintState()`，收集并去重本次 move 产生的脏区后逐区域 `immediate` 失效（注：不承诺减少至 1 次 `paint()`；若实测需要单次 `paint()` 多区域，再启动暂缓项 `painter.invalidateRegions`） |
| P1-2 | `ex/composables/use-tree-rows.js`：`applyTreeToggle`（L140-L177）；`use-table-instances.js`：`onThemeChange`（L36-L63） | `host.relayout()` 末尾已执行 `remeasureVisibleRows` + `recomputeViewWindows` + `redraw`（`use-relayout.js` L106-L108）；两处调用方之后仍无条件再执行一遍（即便 `shift === 0` 或无 `anchor`） | 仅在 `shift !== 0` 改写 `scrollTop` 后补跑 `recomputeViewWindows` + `redraw`（并收敛为 `runAnchoredRelayout`） |
| P1-3 | `ex/shared/text-wrap.js`：`splitOverflowLine`（L192-L210，内层循环 L196） | 对超长不可断词逐字符 `chunk += current[0]` + `current = current.slice(1)` + `measureText`，最坏 O(L²) | 改用二分查找。**硬约束**：二分上界取 `hi = current.length - 1`（与原 `current.length > 1` 语义一致，确保切后余量 ≥1），`lo === 0` 时强取首字符 `current[0]` |
| P1-4 | `ex/spans/spans-method.js`：`fillCoveredCells`（L89-L103）、`resolveDeclColumns`（L131-L164） | `resolveDeclColumns` 每行每个声明键线性扫 1~2 遍 `columns`；`fillCoveredCells` 为每个覆盖格新建一个 `{ row, col }` 对象 | `applySpanMethod` 入口预建 `byKey` / `byField` Map；每个区域只建一个 `anchor = { row, col }` 由其所有覆盖格共享 |
| P1-5 | `ex/shared/theme.js`：`readSnapshot`（L102-L132）、`resolveObserverRoots`（L136）；`table-ex.vue`：`wrapClass`（L436-L441） | `wrapClass` 随滚动态翻转根 class 等操作，及 `.mu-root`/`documentElement` 无关 `class`/`style` 变动，均会经 rAF 触发 `readSnapshot`（约 61 次 `getComputedStyle` 调用）后才被 `snapshotsEqual` 拦截 | 常规变量单次读 `getComputedStyle`；需相对色求值的变量批量写入一组探针节点后统一读取，压低强制 style recalc 次数 |
| P1-6 | `ex/cell-paint/icon-image.js`：`IMAGE_CACHE_LIMIT`（L6）、`imageCache.clear`（L21）、`requestIconImage`（L60） | `imageCache` 满 200 条整表 `clear()` 会导致已加载图片全部重新 `new Image()`；`requestIconImage` 每帧重复 `replace` + `encodeURIComponent` | **仅 `imageCache` 改轻量 LRU** + `requestIconImage` 按 `(svg, color)` 缓存 data URL；`measureCache` 维持现状（改 LRU 反而加重热路径命中开销） |
| P1-7 | `column-types/list.js`：`domItemOf` 调用点（L131 附近） | `dom=true` 时在 `shown.map` 内逐条重复调 `getItemClass(record)`、`getItemStyle(record)` | 外提到 `shown.map` 之前求值一次（对齐 `tag.js`） |

### 4.3 P2 — 细节优化

- `ex/composables/use-table-api.js`：`selectedKey` watch（L130）内对 `newValue` 调了两次 O(n) `findRowByKey`（L31），缓存首次结果。
- `ex/composables/use-relayout.js`：`recomputeViewWindows`（L116）每次滚动 rAF 都浅拷贝生成新 `layout.value`，带动 `stickyStyle`/`spacerStyle`/`headerShadowStyle` 重复求值；`relayoutAndRedraw`（L58）单次最多写 3 次 `layout.value`。仅在相关尺寸变化时更新对应引用或拆出滚动窗口引用。
- `ex/cell-paint/cell-text.js`：`drawWrappedText` 循环内（L192）重复调 `cellFontOf(theme)`，外提到循环前。
- `ex/geometry/row-geometry.js`：`computeRowHeights`（L329）内将 `spans.covered.get(row)` 与 `spans.anchors.get(row)` 外提到列循环外。
- `ex/geometry/row-geometry-controller.js`：`remeasureVisibleRows`（L368）循环内避免对未命中行重复 `{ ...base }` 对象分配；后续可视实测情况评估仅在变高候选列宽变化时清空 `measuredRowHeights`。
- `ex/composables/use-tree-rows.js`：`treeExpandedKeys` watch（L227）`[...next].every(k => current.has(k))` 改为 `for (const k of next)` 避免数组分配。
- `ex/shared/text-wrap.js`：`tokenize`（L61，L102）改为 `source.slice(wordStart, index)` 替代逐字符 `word += source[index]`。
- `base/table.vue`：模板 `<table-row>`（L36/L41）避免每行重复调两次 `getRecordKey(rec)`。
- `base/table.vue`：`setColHoverIndicator`（L286）`tableEl.value.parentNode.scrollLeft` 改为 `wrapEl.value.scrollLeft`（去掉隐式父级 DOM 假设）。
- `column-types/link.js`：未传 `column.links` 时合并 `valueToLinks` 与 `danger → color` 映射为单遍遍历。

---

## 5. 代码复杂度与共享层收敛方案

### 5.1 共享层（`src/components/table/`）

| 模块 | 收敛内容与硬约束 | 涉及文件 |
|---|---|---|
| `table/utils.js`（保持零依赖） | 新增 `sortDirectionOf(orderBy)` 与 `isCheckHeaderColumn(column, headerChecked)`（另确认 `base/table.vue` 模板 L22 内联判定是否改调 `isCheckHeaderColumn`）；`base/table-row.vue` L62 改用已有 `readCellValue(col, record)`（消除 `col.field ?` 与 `col.field != null` 口径差异） | `utils.js`、`base/table.vue`、`base/table-row.vue`、`ex/table-paint/paint-utils.js`、`ex/interaction/click-resolve.js`、`ex/table-paint/paint-header.js`（`isHeaderCheckColumn` L111-L113，第 3 份同式拷贝） |
| `table/column-prepare.js`（新建，独立于 `utils.js`） | 抽取 `prepareColumnBase(column, { genColumnKey, dom })`，收口 `_raw`、`_key`、`resolveColumnType`、`_align`、`_text`、`_value`、`_title`、`_render`；`base` 与 `ex` 各自叠加独有字段。**硬约束**：构建 `_render` 时 `type.compile` 入参恒为**用户原始列**（`base/table.vue` L200 / `ex/cell-paint/cell-content.js` L41），严禁改为传入准备后的包装列 | `column-prepare.js`、`base/table.vue`、`ex/cell-paint/cell-content.js` |
| `table/props.js`（可选） | 统一 `mu-table` 与 `table-ex` 共有的 13 个 props 定义与 validator（`gridlines` / `hoverMode`） | `props.js`、`base/table.vue`、`ex/table-ex.vue` |
| `column-types/` 内部去重 | ① `icon.js` L78 直接复用同文件 `resolveIconEntry`（L16）；② 抽 `wrapArrayValue(value, key)` 供 `tag.js`/`button.js`/`link.js` 复用；③ `number.js`（`NumberColumn`/`CurrencyColumn`）与 `date.js`（`DateColumn`/`DateTimeColumn`）合并工厂内部实现，**硬约束**：保留原 4 个具名导出名及 `compile(column, dom)` 签名不变（防断 `column-types/index.js` 与自检 import） | `column-types/icon.js`、`tag.js`、`button.js`、`link.js`、`number.js`、`date.js` |
| 列类型静态元信息（替掉 6 处类型硬编码位置） | 在已注册列类型对象上按需挂静态元信息（`graphic` / `isEntry` / `acceptsArray` / `editable` / `copyable` / `treeExcluded`），并为未注册的 **`progress`** 在 ex 侧定义统一元数据条目（例如与 `CANVAS_ONLY_TYPES` 合并为描述表）经同一查询函数读取，确保 4 处含 `progress` 清单无遗漏；仅替换下列 6 处，其余保留内联 | 完整 6 处位置（按形态分类）：<br>1. **含 `progress` 的清单（4 处）**：`ex/geometry/row-geometry.js` L78 `GRAPHIC_ITEM_TYPES`、`ex/cell-paint/cell-content.js` L17 `CANVAS_ONLY_TYPES`、`ex/editing/editor-resolve.js` L10-L11 `NON_EDITABLE_TYPES`、`ex/interaction/cell-selection.js` L11 `CELL_COPY_EXCLUDED_TYPES`<br>2. **树列排除清单**：`ex/composables/use-tree-rows.js` L95（`check` / `rec_no`）<br>3. **内联判定与 `canvasKind` 分发**：`ex/cell-paint/cell-painters.js` L174（`link`/`list`）、L202（`tag`）、L119/L125（`canvasKind`）<br>**保留内联不改的同源判定**：`row-geometry.js` L24 `isLinkColumn`、`cell-tooltip.js` L183/L213/L218、`cell-content.js` L62-L65 `isPlainTextColumn` 与 L113 `isArrayValueRejected`、`editor-resolve.js` L62/L64（`typeName === 'text'`）与 L127/L166（`number`/`currency`）、`layout.js` L32-L35（缺省 `'text'`/`'_fallback'`），以及 `check` 专用分支（`click-resolve.js` / `use-cell-click.js` / `spans-method.js` / `paint-header.js`） |

### 5.2 `table-ex` 内部去重与瘦身

- **`painter.js`**：提取 `paintClippedPipeline`，合并 `paintRowBand`（L56）、`paintColBand`（L88）、`paintCellRegion`（L121）、`paintResizeBand`（L153）4 份重复管线模板，并内置 P0-5 的 `x0 < layout.fixedWidth` 守卫。
- **`paint-body.js`**：合并 `paintBodyRow`（L84）与 `paintBodyRowSpans`（L119）（对应结构图 §6.5 待收敛项）。
- **`paint-header.js`**：提取 `forEachHeaderPartition`，消除 `paintHeaderColLines` 与 `paintHeaderCells` 重复的固定列/滚动列 `slice` + `withClip` 逻辑。
- **锚定重排封装**：收敛 `use-tree-rows.js#applyTreeToggle`（L140）与 `use-table-instances.js#onThemeChange`（L36）中同构的「捕获锚点 → `relayout` → 补偿 `scrollTop` → 同步重绘」逻辑。
- **防成环小函数下沉**（严守 `table-ex-structure-map.md` 分层方向，禁止引入 `SPANS → PAINT` 或 `EGEO → PAINT` 反向跨目录边）：
  - `viewportColX` / `viewportRowY`（`paint-utils.js` L27/L31 与 `spans.js` L176/L180）→ **下沉至 `ex/shared/`**（如新建 `shared/viewport-geometry.js`），两层均从 `shared/` 引用，并同步结构图。
  - `isPointInRect`（`hit-test.js` L171、`click-resolve.js` L157、`cell-button.js` L33-L36 内联）→ `ex/shared/cell-identity.js`。
  - `blankTail`（`paint-body.js` / `paint-gridlines.js` / `paint-header.js` / `editor-geometry.js`）→ **下沉至 `ex/shared/viewport-geometry.js`**（`editor-geometry.js` 引用时避免引入 `EGEO → PAINT` 边）。
  - `joinTooltipText`（`cell-tooltip.js` L23 / `item-painters.js`）→ 下沉至 `cell-content.js` 或 `ex/shared/`。
- **魔数清理**：`rowHeight || 36`（`use-relayout.js` L77、`row-geometry-controller.js` L158）与 `?? 10`（`click-resolve.js` L221、`row-geometry.js` L15 `DEFAULT_MAX_ITEMS`）统一复用 `ROW_HEIGHT_FALLBACK` / `MAX_LINES_LIMIT`。
- **消除 setup 期空 `relayout`**：`use-tree-rows.js` 仅用于初始化的 `immediate` watch 改为 setup 阶段显式调用 `resolveInitialExpansion()`。
- **暂缓项**（见 §1.2）：`base/table.scss` L154 底部阴影统一、拆 `item-painters.js`（499 行）与 `use-cell-click.js`（397 行）→ `use-cell-edit`。

---

## 6. 分批执行计划

### 第一批 1a：已确认缺陷修复 + 纯局部低风险 P0

- 缺陷修复：B1（`spans-auto.js` 级联 `Set`）、B2（`tag.js` `isValidTag` 判空）、B3（`base/table.vue` `selectedRecKey.value`）、B4（`fixedLeftColumns` `flush: 'post'` watch + `updateFixedColumnsWidth`）、B5（`mappings.js` 两处 `Object.create(null)`）。
- 卫生清理：C2（`cancelScrolling.cancel()`）、C1 误导注释修正（`button.js` L81、`list.js` L99）。
- 局部 P0 优化：P0-1（`mu-table` 解耦 `placeholder`，保列级优先）、P0-2（`list.js` dots join + `dom=false` 跳过 `title`）、P0-3（`list.js` `render.count` 免分配计数，保 falsy/负/小数 `max` 精确语义）、P0-4（`wrapLines` 单查 LRU）、P0-5（先加 `x0 < layout.fixedWidth` 守卫）、P0-6（`colLineSkipIntervals` 改 `regionsForRows` 行过滤）、P0-8（`tagOverflowPlanOf` 将 `title` 移出循环）。
- 同步补测：
  - `self-checks/spans.js` 补 3 段 `autoRowSpan` 级联切断用例（复现并回归 B1）。
  - 补 `isValidTag(null)`、`mappings.js` `'__proto__'`/`'constructor'`（构造 `'__proto__'` 键须用 `Object.create(null)` 或 `Object.defineProperty`，防字面量语法改写原型导致假阳性）、`list.js` `render.count`（含 `max=0/-1/2.7/'3'`）及 `title: true` 的 `tag` 列 `dom=false` 不构造 `title` 用例。
  - 补 `tag`/`check`/`link` 事件 `payload.column === 原始列` 防回归断言（双端现状即应通过）。

### 第一批 1b：绘制热路径结构收敛（独立提交便于回归归因）

- 执行前按 `agent-docs/knowledge/project/table-ex-refactor-frozen-probe.md` 采集行为冻结基线。
- 落地：`painter.js` 提取 `paintClippedPipeline`、`paint-body.js` 合并 `paintBodyRow`/`paintBodyRowSpans` + P0-7（累加 `y` + 缓存行级 `recordKey` + 外提 `coveredRow`/`anchorRow` + 懒建 `itemRects`）。

### 第二批：共享层收敛 + 交互与大表性能

- 共享层收敛：`table/utils.js` 补 `sortDirectionOf`/`isCheckHeaderColumn`（含 `paint-header.js`）并让 `base/table-row.vue` 接入 `readCellValue`；新建 `table/column-prepare.js`（严守 `type.compile` 原始列契约）；`column-types` 去重（`icon.js`、`wrapArrayValue`、`number.js`/`date.js` 保留原导出名与签名）；静态元信息落地（含 `progress` 与完整 6 处位置分类）。
- 交互与大表性能：P1-1（方案 A）、P1-2（`runAnchoredRelayout`）、P1-3（`splitOverflowLine` 二分 `hi = L - 1`）、P1-4（`spans-method.js` 建 Map + 共享 `anchor`）、P1-5（`theme.js` 批量读快照）、P1-6（仅 `imageCache` LRU + SVG data URL 缓存）、P1-7（`list.js` `getItemClass/Style` 外提）。

### 第三批：结构瘦身与 P2 细节（按需推进）

- §4.3 P2 细节、`table/props.js`、`paint-header.js` 分区辅助、下沉 `viewportColX/Y` 至 `ex/shared/`（及 `isPointInRect` / `blankTail` / `joinTooltipText` / C3）、魔数清理、消除 `use-tree-rows` setup 期空 `relayout`。
- 暂缓项（`base/table.scss` 阴影统一、大文件拆分、`invalidateRegions`）仅在明确确认或基线证明有必要后启动。

---

## 7. 验证与收尾清单

- **前置性能基线（U1）**：在启动第一批代码修改前，按 `agent-docs/knowledge/project/table-ex-performance-profiling.md` 在 `table-ex-benchmark` 页采集并留档基线数据：`measureText` / `setTransform` 计数、`lastPaint.elapsed`、`lastRelayout`、`pointermove` 单次重绘次数、`readSnapshot` 触发频率；每批完成后对照基线复测。
- **自检回归**：运行 `demo/src/data/table-ex/self-checks/` 下全部相关模块（`spans`、`layout`、`painter`、`cell-painters`、`row-geometry`、`row-geometry-controller`、`text-wrap`、`theme`、`interactions`、`editor`、`tree`）。
- **双端交互回归**：
  - `mu-table`：`placeholder` 切换不重编译且列级优先、仅传 `selectedRecord` 点击已选行不重复 emit、`fixedLeftColumns` N→0 与 N→M 切换后 hover 遮挡宽度准确、`tag`/`check`/`link` 事件 `column === 原始列` 防回归。
  - `table-ex`：3 段级联 `autoRowSpan`、横滚与固定列内/外拖拽与脏区绘制、`hover`/`cross`/`cell` 模式、`hoverMode: 'none'` 下格按钮光标仍为 `pointer`、`tag` `+n` pill 与 tooltip、树展开锚定、主题切换。
- **Lint 检查**：对改动范围 `src` 与 `demo/src` 执行 eslint / stylelint（带引号 glob）。
- **知识库同步**：代码落地完成后同步更新 `agent-docs/knowledge/project/table-ex-structure-map.md`（若新增 `column-prepare.js`、`shared/viewport-geometry.js` 或改变依赖边）。
- **外部文档**：未经确认不更新 `skills/`、`docs/`、`docs-site/`。
