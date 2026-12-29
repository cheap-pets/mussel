# table / table-ex 联合重构方案（02-design.md）审核报告

## 1. 元信息与轮次记录

| 项目 | 内容 |
|---|---|
| 评审对象 | `agent-docs/plans/20261229-table-refactor/02-design.md`（2026-12-29 版，未改动） |
| 代码基线 | 工作区 HEAD `111b8e7`，`src/components/table/` 无未提交改动 |
| 评审角色 / 收敛级别 | 两轮均加载 `just-enough`；方案未写收敛级别，均按默认 `standard` 评审 |
| 第 1 轮 | 任务 `T01-review-primary`，槽位 `primary`（首审，隔离 `blind`，角色 `just-enough`）<br>产物：`.jobs/20261229-table-refactor-design-review/tasks/T01-review-primary/output.md`<br>**VERDICT: REJECT** — Blocker 0 \| Major 2 \| Minor 15 \| UNVERIFIED 1（合计 18 条索引项） |
| 第 2 轮 | 任务 `T02-review-peer`，槽位 `peer`（独立复审，上轮 = T01，隔离 `blind`，角色 `just-enough`）<br>产物：`.jobs/20261229-table-refactor-design-review/tasks/T02-review-peer/output.md`<br>**VERDICT: REJECT** — Blocker 0 \| Major 2 \| Minor 18 \| UNVERIFIED 1（合计 21 条索引项） |
| 交叉关系 | T01 18 条中：T02 确认 14 条、修正 4 条（T01 `Mi2`/`Mi5`/`Mi6`/`Mi8` 对应 T02 `Mi2`/`Mi5`/`Mi6`/`Mi8`）；T02 另新增 3 条 Minor（`Mi9`、`Mi17`、`Mi18`）。<br>合并去重后独立问题共 **21 条**（Major 2、Minor 18、UNVERIFIED 1），全部在 T02 索引中有对应项，无仅存在于 T01 而未被 T02 覆盖的条目。 |
| 本报告核验 | 复跑 T01 `verify-b1.mjs`：退出码 1（预期内 = B1 缺陷复现成功，子类实际 `[0,4) [4,6)`，期望 `[0,2) [2,4) [4,6)`）；复跑 T02 `verify-peer.mjs`：退出码 0，21 项断言全部 PASS。 |

## 2. 最终审核结论

- **整体 VERDICT：REJECT（需修订后执行，非推倒重做）。**
- **主要理由**：
  1. **缺陷定性存在系统性误报，且含反向引入缺陷的设计风险（Major M1）**：§3「已确认缺陷」B2/B3/B4 不成立——双端 `type.compile` 入参恒为用户原始列，事件 `payload.column` 今日已是原始引用（脚本 5 项 payload 断言 PASS）。B3/B4 源码确无 `column._raw ?? column` 守卫，若按 §5.1 新建 `column-prepare.js` 时误改成 `type.compile(包装列, dom)`，会真实制造包装列泄漏（脚本反向验证成立）。B8/B9 亦非可观察缺陷（B7 修复条件不全，见 Mi2）。
  2. **核心交互性能项方案与目标脱节（Major M2）**：P1-1「收集脏区后一次 `syncPaintState()` 统一失效」在现 painter 架构下不可达——`use-paint-state.js#invalidate` 恒 `immediate: true` 逐区域同步绘制，rAF 队列多区域会合并为整幅重绘且被源码注释明确禁止。按字面实施要么不减少同步 paint 次数，要么退化为整幅重绘。
  3. **18 项 Minor 涉及触发条件、收益量级、静态元信息覆盖范围与实施契约约束**，若直接照方案文本实施，会出现 B7 修复不生效、P0-1 列级 `placeholder` 被覆盖、P0-3 `max=0` 语义改变、P0-8 被错误降级、静态元信息替换漏掉 `progress` / 树形列判定、合并工厂断自检 import 等问题。
- **方案中已核实成立、可保留的主体**：
  - B1（`Map<colIndex, Set<row>>` + `.has(row)`）、B5（`isValidTag` 判空）、B6（`selectedRecKey.value` 比较）缺陷成立且修复方向正确。
  - §2 边界约束表 10 项依据全部存在（仅 1 处引用行号偏差，见 Mi14）。
  - P0-1（方向成立，补 Mi17 兜底顺序）、P0-4、P0-5（条件式修复本身正确，改表述）、P0-7、P1-2、P1-3（补二分上界约束）、P1-4、P1-5（触发源已核实）、P1-7 及 §4.3 P2 各项的循环/调用结构冗余均静态核实存在。
  - §5.1 ①②③ 去重方向、§5.2 其余去重项与 §7 自检/benchmark 验证入口均核实存在。

## 3. 问题总索引（最终合并口径）

统计（合并去重后）: Blocker 0 | Major 2 | Minor 18 | UNVERIFIED 1

| 最终编号 | 严重度 | 设计位置 | 简述 | T01 编号 / T02 编号 | T02 对 T01 处置 |
|---|---|---|---|---|---|
| M1 | Major | §3 B2–B4 + §5.1 `column-prepare.js` | B2–B4 误报；`column-prepare` 若改变 compile 入参会反向引入包装列泄漏 | T01 M1 / T02 M1 | 确认 |
| M2 | Major | §4.2 P1-1 | 「一次 `syncPaintState` 统一失效」在现 painter 下不可达 | T01 M2 / T02 M2 | 确认 |
| F-Mi1 | Minor | §3 B9 / B8 | B9、B8 非可观察缺陷，应移入一致性清理 | T01 Mi1 / T02 Mi1 | 确认 |
| F-Mi2 | Minor | §3 B7 | 修复缺触发（改 `fixedLeftColumns` 不发 resize）；补触发后 `onResize` 有/无 `th` 分支重算即完整 | T01 Mi2 / T02 Mi2 | 修正（本报告对 T02 的 N→M 论据再作精确化） |
| F-Mi3 | Minor | §4.1 P0-2 | tag.js 两分支 `showTitle` 已短路；真实死计算仅 list.js dots join | T01 Mi3 / T02 Mi3 | 确认 |
| F-Mi4 | Minor | §4.1 P0-5 | 「列宽拖拽时恒成立」表述过强；条件式修复正确 | T01 Mi4 / T02 Mi4 | 确认 |
| F-Mi5 | Minor | §4.1 P0-8 | T01 建议降 P2 依据不成立：tag 条目数 m 不受 `MAX_LINES_LIMIT=10` 钳制，保持 P0 | T01 Mi5 / T02 Mi5 | 修正 |
| F-Mi6 | Minor | §4.1 P0-6 | 「跨 pass 复用」需新增帧级缓存，本轮只做行过滤；删除不存在的 `beginSpanFrame` 引用 | T01 Mi6 / T02 Mi6 | 修正 |
| F-Mi7 | Minor | §4.2 P1-6 | measure 缓存改 LRU 成本收益不成立，仅 `imageCache` 改 LRU | T01 Mi7 / T02 Mi7 | 确认 |
| F-Mi8 | Minor | §5.1 ④ `progress` 元信息 | `progress` 未注册无类型对象可挂元信息；含 `progress` 清单实为 4 处（T01 漏列 `cell-content.js`） | T01 Mi8 / T02 Mi8 | 修正 |
| F-Mi9 | Minor | §5.1 ④ 硬编码清单数 | 「5 处硬编码列表」实为 6 处；漏 `use-tree-rows.js` L95，且 `cell-painters.js` 是内联判定而非清单 | T02 新增 Mi9 | 新增（T01 未覆盖） |
| F-Mi10 | Minor | §5.1 `utils.js` 涉及文件 | 漏 `paint-header.js` L111-L113 `isHeaderCheckColumn`（第 3 份同式拷贝） | T01 Mi9 / T02 Mi10 | 确认 |
| F-Mi11 | Minor | §5.2 `viewportColX`/`viewportRowY` 收口 | 收口位置未指定；直引 paint-utils 会新增 `SPANS → PAINT` 依赖边，应下沉 `ex/shared/` | T01 Mi10 / T02 Mi11 | 确认 |
| F-Mi12 | Minor | §4.3 `mappings.js` | 须同时覆盖 `mappingsFromOptions` L6 与 `normalizeMappings` L42；应升级为缺陷修复项 | T01 Mi11 / T02 Mi12 | 确认 |
| F-Mi13 | Minor | 方案头部 | 缺 just-enough `设计边界` / `决策记录`（收敛级别、非目标、暂缓/待决项无记录） | T01 Mi12 / T02 Mi13 | 确认 |
| F-Mi14 | Minor | 全文行号 | 多处行号漂移（table.vue 等合计 14 处位置偏差），应按符号锚点重标 | T01 Mi13 / T02 Mi14 | 确认（T02 补全） |
| F-Mi15 | Minor | §6 第一批 | 标「零风险 P0」但混入 `paintClippedPipeline` 提取与 `paintBodyRow` 合并两处热路径结构改动，应拆 1a/1b | T01 Mi14 / T02 Mi15 | 确认 |
| F-Mi16 | Minor | §4.2 P1-3 / §4.1 P0-3 | 实施约束缺失：二分上界 `hi = L − 1`；`render.count` 对 falsy/负/小数 max 的实测语义 | T01 Mi15 / T02 Mi16 | 确认 |
| F-Mi17 | Minor | §4.1 P0-1 | 未写列级 `placeholder` 优先的模板兜底顺序，直改会覆盖列级 `placeholder` | T02 新增 Mi17 | 新增（T01 未覆盖） |
| F-Mi18 | Minor | §5.1 ③ 合并工厂 | 合并 `number.js`/`date.js` 须保留原导出名与 `compile(column, dom)` 签名，防断自检 import | T02 新增 Mi18 | 新增（T01 未覆盖） |
| U1 | UNVERIFIED | §4 全部性能量级主张 | 循环/调用结构已核实存在，但收益量级未实测、设计未附基线数据 | T01 U1 / T02 U1 | 确认 |

## 4. 逐条详述与最终裁定

### 4.1 Major（2 条）

#### M1 — B2/B3/B4 为误报；`column-prepare.js` 存在反向引入包装列泄漏的风险

- **位置**：设计 §3 B2（L39）、B3（L40）、B4（L41）；§1 目标 1（L11）；§5.1 `column-prepare.js`（L100）；§6 第一批补测与 §7 回归项（L128、L145）。
- **最终裁定：确认（成立，Major，必须修改）**。T01 M1、T02 M1 一致，脚本双向验证支持。
- **裁定依据**：
  - 双端 `type.compile` 入参恒为用户原始列：`base/table.vue` L200 `type.compile(el, true)`（`el` 来自 `props.columns`，包装壳 `col = { ...el, _raw: el }` 在 L187 另建）；`ex/cell-paint/cell-content.js` L94 → L41 `type.compile(column)`（`column` 为原始列）。
  - 逐项核对：B2 `link.js` L46 派生对象 `_raw: column` 回指原始列，经 `list.js` L100 `columnRef = column._raw ?? column` 解析回原始列；B3 `tag.js` L46/L57/L93 与 B4 `check.js` 直接 emit 的 `column` 即原始列（table-ex 侧另走 `click-resolve.js` L109 `raw`）。脚本实测 tag（canvas/dom）、check、list、link 共 5 项 `payload.column === 原始列` 全部 PASS。
  - 风险真实存在但方向相反：`tag.js`（L46/L57/L93）与 `check.js`（L24/L26）确实**没有** `column._raw ?? column` 守卫（不同于 `list.js` L100、`button.js` L82）。脚本反向验证：若把带 `_raw` 的包装列传给 `TagColumn.compile`，`payload.column` 立即变为包装对象。因此风险来自 §5.1 `prepareColumnBase` 若把 compile 入参改为准备产物，而非现状缺陷。
- **修订要求**：
  1. §3 表移除 B2/B3/B4，另立「防御性统一 / 一致性清理（非缺陷）」小节；写明 B3/B4 现状无守卫，守卫属可选加固而非修复现行 bug（在 compile 入参保持原始列的前提下非必需）。
  2. §5.1 `column-prepare.js` 增加硬约束与验收判据：「构建 `_render` 时 `type.compile` 入参恒为原始列（base `table.vue` L200 / ex `cell-content.js` L41）」，不得改为传准备产物。
  3. §6 补测与 §7 回归改写为防回归断言（双端断言 `tag`/`check`/`link` 事件 `column === 原始列`，今日即通过）。
  4. 顺带纠正 `button.js` L81、`list.js` L99 暗示 compile 接收包装列的误导性注释。

#### M2 — P1-1「一次 `syncPaintState()` 统一失效」与现 painter 重绘机制不匹配

- **位置**：设计 §4.2 P1-1（L69）。
- **最终裁定：确认（成立，Major，必须修改）**。T01 M2、T02 M2 一致。
- **裁定依据**：
  - `use-paint-state.js` L115-L119 `invalidate(region)` = `syncPaintState()` + `painter.invalidate(..., { immediate: true })`，即同步单区域 `paint()` + `endSpanFrame`。L112-L114 注释明确禁止脏区重绘走非 immediate 路径（持久 `paintState` 原地变更后须同步应用，且 rAF flush 应用的是上次绘制 state）。
  - `painter.js` L352-L360 `flush()` 多区域时 `regions.length === 1 ? regions[0] : null` 合并为整幅重绘。
  - 因此设计字面方案只有两种结果：① 一次 `syncPaintState` + 逐区域 immediate 失效 → 只省 N−1 次字段赋值（约 30 字段），同步 paint 次数和 `endSpanFrame` 次数不降；② 走 rAF 合并 → hover 从脏带退化为整幅重绘且违反约束。region 形状仅 `{rows}/{cols}/{cell}/{header}/{colFrom}`，cross 模式行带 + 列带无合并形状。
  - 设计指出的重复开销本身存在：`updateHoverItem` 逐格 invalidate（≤2）、`updateHover` 额外 `syncPaintState` + 逐区域 invalidate（cross ≤3）、`updateCellButtonHover` 逐格 invalidate（≤2）；`applyItemCursor` 与 `updateCellButtonHover` 重复调 `isCellButtonHit`。
- **修订要求**（二选一写入设计）：
  - **方案 A（推荐，范围收窄）**：改为「复用 `isCellButtonHit` 结果 + 去掉 `updateHover` 内冗余 `syncPaintState` + 三处 updaters 区域去重后逐区域 immediate 失效」，删除「6→1 次重绘」预期。
  - **方案 B（新增能力）**：给 painter 增加 `invalidateRegions(regions)`，在单次 `paint()` 内循环绘制多个区域（一次 `setTransform`、一次 `endSpanFrame`），明确作为新增 API 设计并评估各 region clip 顺序。

### 4.2 Minor（18 条，编号按合并口径，标注 T01/T02 原编号）

#### F-Mi1（T01 Mi1 / T02 Mi1，确认）— B9、B8 非可观察缺陷

- **位置**：设计 §3 B9（L46）、B8（L45）。
- **最终裁定：确认**。B9 与 B8 应移出「已确认缺陷清单」。
- **裁定依据**：B9 中 `hit-test.js` L16-L22 `contentRightEdgeX` 与 `paint-utils.js` L46-L50 `contentRightXOf` 仅在「全部列固定且 `scrollLeft > 0`」时取值不同；但全固定且可横滚意味着 `Σ列宽 > containerWidth > x`，`colAt`（`layout.js` L240-L251 → L221-L227 `findFixedColumn`）恒命中列，`beyondCols` 分支不可达。B8 中 `cancelScrolling`（`table.vue` L339-L341）仅写 `scrolling.value` ref，组件卸载后无 DOM 触达。
- **修订建议**：将 B8/B9 移入「一致性/卫生清理（非缺陷）」小节，同步调整 §6/§7 中把它们当缺陷验证的表述。

#### F-Mi2（T01 Mi2 / T02 Mi2）— B7 修复缺触发；补触发后现有 `onResize` 分支即可完整重算

- **位置**：设计 §3 B7（L44）。
- **最终裁定：确认 T01「缺触发」核心结论；确认 T02 对 N→M 场景的补充方向，但精确化其根因表述**（本报告结合源码对 T02 论据再作修正）。
- **裁定依据**：
  - 缺触发属实：`table.vue` L317-L336 `onResize` 仅由模板 L8/L9 `@sizechange`（ResizeObserver）触发；`.fixed-col`（`table.scss` L64-L67）仅 `position/z-index`，改变 `fixedLeftColumns` 不改表格尺寸 → `onResize` 不触发，设计「无 `th` 时置 0」不会执行。
  - T02 指出 N→M（`0<M<N`）场景也需覆盖，方向正确（仅写「无 `th` 时置 0」或执行者按字面新写独立逻辑容易漏掉 N→M）。但按当前源码 L331-L333 `if (th) { fixedColumnsWidth.value = th.offsetLeft + th.offsetWidth }`，`onResize` 只要被触发，`th` 存在时本来就会按新末固定列重算宽度，不存在「有 `th` 就不重算」。N→M 残留与 N→0 残留同源于**未触发重算**。
  - `fixedColumnsWidth` 仅被 `setColHoverIndicator`（L285）消费，错误值会导致固定列 hover 指示条遮挡量算错。
- **修订建议**：B7 保留为缺陷，修复方案明确为「抽出不带节流的 `updateFixedColumnsWidth()`（有 `th` 写 `th.offsetLeft + th.offsetWidth`，无 `th` 写 0），`watch(() => props.fixedLeftColumns, ...)` 中直接调用（或在节流 `onResize` 后 `.flush()`），保证 N→0 与 N→M 固定列变化后均立即重算」。

#### F-Mi3（T01 Mi3 / T02 Mi3，确认）— P0-2 对 tag.js 死计算的判定有误

- **位置**：设计 §4.1 P0-2（L57）。
- **最终裁定：确认**。
- **裁定依据**：`tag.js` L77 `item.title = showTitle && tags.slice(idx).map(...).join('\n\n')` 及 L45 canvas 分支均已被 `showTitle &&` 短路，脚本实测 `title: false` 时 `join` 调用 0 次。真实死计算仅 `list.js` L120-L123 `itemArgs` 内 dots 条目的 `labels.slice(idx).join('\n\n')`（不受 `showTitle` 门控，脚本实测未启用 title 仍调用 1 次）；`text.js` L57 `showTitle && text`、`icon.js` L90 `showTitle && value` 为常数级开销。
- **修订建议**：P0-2 表述收窄为「`list.js` `itemArgs` 的 dots join 死计算 + 各类型 `dom=false` canvas 分支不必要的 title 字段构造」，删去「tag.js `dom=true` 下 `showTitle === false` 也照算」。

#### F-Mi4（T01 Mi4 / T02 Mi4，确认）— P0-5「列宽拖拽时恒成立」表述过强

- **位置**：设计 §4.1 P0-5（L60）。
- **最终裁定：确认**。
- **裁定依据**：`painter.js` L96 / L131 `x0 = Math.max(viewportColX(layout, from), 0)`，而 `viewportColX = colLefts[col] − (col < fixedCount ? 0 : scrollLeft)`。横滚后或 `colFrom` 落在固定列内时，`x0` 可小于 `layout.fixedWidth`，此时 `eraseClipRegion` 擦掉的固定区部分必须由 `paintFixedArea` 重绘。
- **修订建议**：条件式修复本身正确（`x0 < layout.fixedWidth` 时才调用 `paintFixedArea`）予以保留；仅把「（列宽拖拽时恒成立）」改为「未横滚且绘制起点列位于固定区右侧时不需重绘固定区」。

#### F-Mi5（T01 Mi5 / T02 Mi5，修正 T01）— P0-8 不应降级，T01 的 10 条上界推断不成立

- **位置**：设计 §4.1 P0-8（L63）。
- **最终裁定：维持设计原判（保持 P0），否决 T01「降 P2」建议**。这是两轮间唯一结论反转的条目，T02 证据更充分。
- **裁定依据**：T01 认为 `cell-content.js` L22-L26 `clampLimit` 把条目数钳在 `MAX_LINES_LIMIT = 10`，故 `tagOverflowPlanOf` 内层 join 最多 10 项、收益有限。T02 核查发现 `_maxItems` 仅被 `cell-painters.js` L179 → `drawLinkItems`（link/list 竖排）消费；tag 列走 `drawItems`（L190-L203），条目数来自 `tag.js` L40 `(max ? tags.slice(0, max) : tags)`，其中 `max` 取自 `tagOption.max`（`tag.js` L21）**未经任何钳制**，不传 `max` 时为 `tags.length`（无上界）。`item-painters.js` L156-L174 循环内每次执行 `items.slice(k).map(...).filter(...).join('；')` 的 O(m²) 开销真实且无 10 的上界约束。
- **修订建议**：P0-8 保持 P0 与现有优化方案（循环内只记 `shown = k`，循环后一次性生成 title），无需降级。

#### F-Mi6（T01 Mi6 / T02 Mi6，修正 T01）— P0-6 跨 pass 复用本轮不做；删除不存在的 `beginSpanFrame` 引用

- **位置**：设计 §4.1 P0-6（L61）；T01 详述 Mi6 的论据笔误。
- **最终裁定：确认设计删去「跨 pass 复用」的建议；同时采纳 T02 对 T01 引用符号的修正**。
- **裁定依据**：
  - `colLineSkipIntervals`（`paint-gridlines.js` L68-L91）改用 `regionsForRows(spans, rows.from, rows.to)` 语义等价（已核 `paintSegmentedVLine` L52-L62 对完全在 `[yFrom, yTo]` 外的区间不影响绘制结果），行过滤即取得主收益；跨 pass 复用需新增帧级缓存状态，收益仅为第二次约 34 次 Map 查询。
  - T01 提到缓存生命周期挂在 `beginSpanFrame` 单例上，但仓库全量 grep 不存在 `beginSpanFrame`（只有 `painter.js` L236 等处调用的 `endSpanFrame`，见 `paint-body.js` L17）。T02 更正准确。
- **修订建议**：P0-6 本轮只保留 `regionsForRows` 行过滤，删去「单帧内跨 pass 复用结果」；后续修订文档或注释不得引用 `beginSpanFrame`。

#### F-Mi7（T01 Mi7 / T02 Mi7，确认）— P1-6 缓存 LRU 化只应做 imageCache

- **位置**：设计 §4.2 P1-6（L74）。
- **最终裁定：确认**。
- **裁定依据**：`theme.js` L190-L206 `createMeasureCache` 现为 `has + get` 两次查找、满 2000 一次 `clear`；改 LRU 后每次命中变为 `get + delete + set`（与 `text-wrap.js` L294-L317 `createWrapCache` 同形态），最热路径成本增加，收益仅是避免每 2000 新键一次的批量 `measureText`。而 `icon-image.js` L21 `imageCache.clear()` 会让已加载图片全部重新 `new Image()`，抖动代价高。
- **修订建议**：P1-6 改为「仅 `imageCache` 改轻量 LRU + `requestIconImage` 按 `(svg, color)` 缓存 data URL；`measureCache` 维持现状」。`requestIconImage` 的 data URL 缓存本身设计已含，未被判为问题。

#### F-Mi8（T01 Mi8 / T02 Mi8，修正 T01）— `progress` 静态元信息落点缺失；含 `progress` 清单实为 4 处

- **位置**：设计 §5.1 ④（L102）。
- **最终裁定：确认问题成立，修正 T01 对涉及清单的计数遗漏**。
- **裁定依据**：`progress` 未在 `column-types/index.js` L24-L41 注册，`cell-content.js` L17 以 `CANVAS_ONLY_TYPES = { progress: true }` 独占，`resolveColumnType('progress')` 回退 `TextColumn`——若只给已注册列类型对象挂 `graphic` 等静态元信息，`progress` 会丢失这些标记。含 `progress` 的硬编码清单实为 **4 处**（T01 只列了其中 3 处、漏了 `cell-content.js`）：`row-geometry.js` L78 `GRAPHIC_ITEM_TYPES`、`cell-content.js` L17 `CANVAS_ONLY_TYPES`、`editor-resolve.js` L10-L11 `NON_EDITABLE_TYPES`、`cell-selection.js` L11 `CELL_COPY_EXCLUDED_TYPES`。
- **修订建议**：为 `progress` 指定元信息落点（如 ex 侧 `CANVAS_ONLY` 类型描述对象并入统一查询函数，或显式保留 `resolveColumnType` 对 `progress` 的特判），并在设计列出上述完整 4 处清单。

#### F-Mi9（T02 新增 Mi9）— 「5 处硬编码类型列表」实为 6 处且形态不一

- **位置**：设计 §5.1 ④（L102）、§6 第二批（L132）。
- **最终裁定：确认（T02 新增，T01 未覆盖）**。
- **裁定依据**：除 5 处文件外，漏了 `use-tree-rows.js` L95 `cols.findIndex(col => col.type !== 'check' && col.type !== 'rec_no')`（树形列缺省选取排除判定）。且 `cell-painters.js` 并非「类型列表」，而是 L174 `col.type === 'link' || col.type === 'list'`、L202 `col.type === 'tag'` 两处内联判定，以及 L119/L125 按 `content.canvasKind` 分发。
- **修订建议**：把设计中的「5 处硬编码列表」更正为「6 处类型名硬编码位置」，并区分形态（数组清单 / 内联条件判定 / `canvasKind` 分发），明确哪些挂类型静态元信息（如 `isTreeExcluded`、`graphic`）、哪些保留内联或改挂 `canvasKind`。

#### F-Mi10（T01 Mi9 / T02 Mi10，确认）— `utils.js` 收敛行漏列 `paint-header.js`

- **位置**：设计 §5.1 第 1 行「涉及文件」（L99）。
- **最终裁定：确认**。
- **裁定依据**：`ex/table-paint/paint-header.js` L111-L113 `isHeaderCheckColumn(state, raw)` 与 `ex/interaction/click-resolve.js` L38-L46 `isCheckHeaderColumn`、模板 `base/table.vue` L22 内联判定共 3 份同式逻辑。设计只列了后两者所在文件。
- **修订建议**：在涉及文件列补上 `ex/table-paint/paint-header.js`（同时明确模板 L22 内联判定是否改用 `isCheckHeaderColumn`）。

#### F-Mi11（T01 Mi10 / T02 Mi11，确认）— `viewportColX`/`viewportRowY` 收口位置须下沉 `ex/shared/`

- **位置**：设计 §5.2「防成环小函数下沉」第 2 条（L112）。
- **最终裁定：确认**。
- **裁定依据**：`spans.js` L176-L182 `viewportXOf`/`viewportYOf` 与 `paint-utils.js` L27-L33 `viewportColX`/`viewportRowY` 同式。`table-ex-structure-map.md` L64 定义依赖方向为 `SPANS --> SHARED`，L58 为 `PAINT --> CELL & SPANS & SHARED & EGEO`；若让 `spans.js` 直接 import `paint-utils.js` 会新增 `SPANS → PAINT` 反向跨目录边。
- **修订建议**：明确将 `viewportColX`/`viewportRowY` 下沉至 `ex/shared/`（如新建 `shared/viewport-geometry.js`），`paint-utils.js` 与 `spans.js` 均从该处引用，并同步结构图。

#### F-Mi12（T01 Mi11 / T02 Mi12，确认）— `mappings.js` 原型键问题范围与分级偏差

- **位置**：设计 §4.3 最后一条（L89）。
- **最终裁定：确认（升级为缺陷修复项）**。
- **裁定依据**：`mappings.js` 有两处 `map = {}`：`mappingsFromOptions` L6（执行 `map[String(item.value)] = ...`，键为 `'__proto__'` 且值为字符串时赋值被静默忽略）与 `normalizeMappings` L42（L58 `map[String(v)] || map.default` 查表时 `'constructor'`、`'toString'` 等键会命中 Object 原型属性）。设计只提了 `normalizeMappings` 且归入 P2「细节优化」。
- **修订建议**：两处均改 `Object.create(null)`；从 §4.3 P2 移入缺陷修复项（并入第一批缺陷修复清单与回归用例）。

#### F-Mi13（T01 Mi12 / T02 Mi13，确认）— 方案头部缺「设计边界 / 决策记录」

- **位置**：设计 L1-L6（头部）、§5.1 ③（L102）、§5.2 末尾（L115-L118）。
- **最终裁定：确认（按 just-enough 角色契约要求补齐）**。
- **裁定依据**：方案未声明收敛级别（默认 `standard`）、未显式列出非目标；以下条目实为暂缓或待决却无决策记录：§5.2 `base/table.scss` 底部阴影统一（自述「确认后再动」）、§5.2 按需拆分大文件、§5.1 ③ `Intl.NumberFormat` 实例缓存（可选）。
- **修订建议**：头部补 `设计边界`（目标/成功标准、硬约束 = §2 表、非目标如「不为 mu-table 新增 progress」「不改 computeRowHeights 签名」、收敛级别 `standard`）与 `决策记录`（可直接采纳两轮一致给出的 4 条建议：`[已决]` compile 入参恒为原始列与 title 双端分叉保持；`[暂缓]` 底部阴影统一；`[暂缓]` 大文件拆分 / measure 缓存 LRU / 跨 pass 网格线缓存；`[待决]` `Intl.NumberFormat` 缓存）。

#### F-Mi14（T01 Mi13 / T02 Mi14，确认并由 T02 补全）— 全文多处行号漂移

- **位置**：设计全文引用行号处。
- **最终裁定：确认**。
- **裁定依据**（设计标注 → 当前实际）：
  - `base/table.vue`：B6 L335 → L364-L376（`onCellClick`，L367 比较）；B7 L306 → L317-L336（`onResize`）；B8 L375 → L394-L399（`onBeforeUnmount`）；P0-1 L164-L194 → L181-L215（`internalColumns`，L206 写 placeholder）；P2 L27 → L36/L41（`getRecordKey` 两次调用）；P2 L289 → L286（`parentNode.scrollLeft`）；另 B6 模板 L41 引用准确。
  - 其他文件：`base/table.scss` L129 → L154；`cell-text.js` L173 → L192；`cell-content.js` L129 → L133；`use-relayout.js` L76 → L77；`row-geometry-controller.js` L156 → L158；`click-resolve.js` L218 → L221；`row-geometry.js` L16 → L15（`DEFAULT_MAX_ITEMS`）；§2 `self-checks/layout.js` L177 → L196。
  - 已核实准确无需改的引用：`item-painters.js` 499 行、`use-cell-click.js` 397 行。
- **修订建议**：修订设计时以符号名（`onCellClick` / `onResize` / `onBeforeUnmount` / `internalColumns` / `drawWrappedText` / `colLineSkipIntervals` 等）为主锚点，行号按当前源码重标。

#### F-Mi15（T01 Mi14 / T02 Mi15，确认）— §6 第一批混入非零风险结构改动

- **位置**：设计 §6 第一批（L124-L128）、§5.2 `paint-body.js` 合并（L107）。
- **最终裁定：确认**。
- **裁定依据**：`painter.js` 提取 `paintClippedPipeline` 合并 4 条管线（`paintRowBand` L56-L85 / `paintColBand` L88-L118 / `paintCellRegion` L121-L150 / `paintResizeBand` L153-L183）与 `paint-body.js` 合并 `paintBodyRow` / `paintBodyRowSpans`（L84-L158）属于绘制热路径结构改动，不是「零风险 P0」；与 B1–B9 缺陷修复放在同一批会导致回归难以归因。
- **修订建议**：第一批拆为 1a（缺陷修复 + 纯局部微优化）与 1b（`paintClippedPipeline` 提取、`paintBodyRow` 合并等结构收敛）；1b 前按 `agent-docs/knowledge/project/table-ex-refactor-frozen-probe.md` 采集行为冻结基线。

#### F-Mi16（T01 Mi15 / T02 Mi16，确认并经脚本实测补充）— P1-3 / P0-3 关键边界语义约束未写

- **位置**：设计 §4.2 P1-3（L71）、§4.1 P0-3（L58）。
- **最终裁定：确认**。
- **裁定依据**：
  - `text-wrap.js` L192-L210 `splitOverflowLine` 内层循环条件为 `current.length > 1`，保证每次切分后剩余串至少 1 个字符；若改为二分查找直接取 `current.length` 作上界，会把余量切到 0 改变行为，故二分上界须取 `hi = current.length − 1`，且 `lo === 0` 时按 L201-L204 逻辑强取 1 字符。
  - `list.js` L117 `shown = max ? entries.slice(0, max) : entries`。脚本对 6 组 `max` 实测 `render.count` 与渲染 `items.length` 完全一致：`max = undefined` → 5（全量）、`0` → 5（falsy 走全量，**不是** `slice(0,0)` 的 0）、`−1` → 4（`slice(0,-1)` 去末项）、`2.7` → 2、`'3'` → 3、`2` → 2。设计写「非正/非整数 max 回退原 slice 语义」对 `max = 0` 表述错误（falsy 不是 slice 语义而是全量语义）。
- **修订建议**：P1-3 补「二分上界 `hi = current.length − 1`，`lo === 0` 时回退强取首字符」；P0-3 改为「`max > 0 && Number.isInteger(max)` 时达上限 break；其余情况保持与 `shown = max ? entries.slice(0, max) : entries` 完全相同的计数语义（falsy 返回全长，非整数/负数按 `slice` 结果长度）」。

#### F-Mi17（T02 新增 Mi17）— P0-1 模板兜底顺序须保证列级 `placeholder` 优先

- **位置**：设计 §4.1 P0-1（L56）。
- **最终裁定：确认（T02 新增，T01 未覆盖）**。
- **裁定依据**：现有 `table.vue` L206 `col.placeholder ??= props.placeholder` 的语义是列级 `placeholder` 优先、表级兜底；`table-row.vue` L29 模板读 `{{ cell.text ?? cell.col.placeholder }}`。改 `provide(toRef(props, 'placeholder'))` 后若模板只写 `cell.text ?? injected`（或把 `injected` 放在 `col.placeholder` 前），列对象自身的 `placeholder` 会被表级覆盖。对照 `table-ex` 侧 `cell-painters.js` L220 也是 `content.text ?? col.placeholder ?? placeholder` 三级顺序。
- **修订建议**：P0-1 方案中明确写出模板兜底表达式为 `cell.text ?? col.placeholder ?? injectedPlaceholder`（injected 取 `provide` 的 ref 值）。

#### F-Mi18（T02 新增 Mi18）— 合并 `number.js`/`date.js` 工厂须保留原导出名与签名

- **位置**：设计 §5.1 ③（L102）、§6 第二批（L132）。
- **最终裁定：确认（T02 新增，T01 未覆盖）**。
- **裁定依据**：`number.js` L4-L28 / L30-L55（`NumberColumn` / `CurrencyColumn`）与 `date.js` L5-L24 / L26-L45（`DateColumn` / `DateTimeColumn`）内部仅默认配置不同，合并工厂本身可行；但 `column-types/index.js` L3-L15 直接 import 这 4 个具名导出，demo 自检也直接引用列类型对象调 `.compile`（如 `demo/src/data/table-ex/self-checks/cell-painters.js` L1351、L1566 `TagColumn.compile(...)`）。合并后若改名或改导出形态会断 import。（注：自检对 `number`/`date` 4 个符号的直接引用清单在 T02 标为抽样核验，未穷尽。）
- **修订建议**：在 §5.1 ③ 显式补约束「合并工厂内部实现，但保留 `NumberColumn`/`CurrencyColumn`/`DateColumn`/`DateTimeColumn` 原导出名及 `compile(column, dom)` 签名不变」。

### 4.3 UNVERIFIED（1 条）

#### U1 — §4 全部性能收益量级主张未实测

- **位置**：设计 §4（P0/P1 分级理由、P0-6「数千~数万条」regions、P1-5「~60 次强制同步样式重算」等量级描述）。
- **最终裁定：确认未验证状态（UNVERIFIED），不阻塞结构类优化项的存在性判定，但影响「P0 高收益」排序的实证性**。
- **裁定依据**：两轮均已静态核实循环、重复调用、重复分配等代码结构确实存在（如 `text-wrap.js` L280、`paint-body.js` L70/L88、`use-relayout.js` L106-L108 + `use-tree-rows.js` L175-L176 + `use-table-instances.js` L60-L62、`spans-method.js` L89-L104 + L131-L164、`list.js` L136、`use-table-api.js` L131-L146），且 P1-5 触发链路已核实具体（`table-ex.vue` L436-L441 根 class 随滚动态翻转 `--y-scrolled` 等 → `theme.js` L317-L322 `resolveObserverRoots` 含 `componentRoot` → `readSnapshot` L102-L132 每次约 61 次 `getComputedStyle`，经 rAF + `snapshotsEqual` L247-L266 门控后通常 no-op）。但均未在 benchmark 页实测耗时、分配次数或重绘次数前后差值。
- **处理建议**：
  1. 修订方案时避免把未经实测的倍数/条数写成既成收益结论（保留「代码结构上存在重复扫描」的事实陈述即可）。
  2. 在 §7 已列的 `table-ex-benchmark` 验证环节中明确**前置采集优化前基线**（`measureText`/`setTransform` 计数、`lastPaint.elapsed`、`lastRelayout`、pointermove 单次重绘次数），与各批次优化后对比；P2 级或争议项（如 P1-6 measure 缓存）以实测结果决定是否推进。

## 5. 修订建议优先级与落地顺序

按「先消除错误前提与反向风险，再修核心方案逻辑，最后补边界约束与格式」排序：

### 优先级 P0 — 动手改代码前必须先完成的设计修订（阻塞项）

1. **清理缺陷清单与 compile 契约（M1 + F-Mi1 + F-Mi2 + F-Mi12）**：
   - §3 移除 B2/B3/B4/B8/B9；B3/B4 的 `column._raw ?? column` 归入「可选防御性加固」，B8/B9 归入「一致性清理」；B1/B5/B6 保留。
   - B7 改为 `watch(fixedLeftColumns)` 直接触发非节流的固定列宽度重算（有 `th` 写实际右缘、无 `th` 写 0，覆盖 N→0 与 N→M）。
   - `mappings.js` 两处 `Object.create(null)` 从 P2 升入缺陷修复。
   - §5.1 `column-prepare.js` 写入「`type.compile` 入参恒为原始列」硬约束；§6/§7 将对应项改为防回归断言，纠正 `button.js`/`list.js` 误导注释。
2. **重写 P1-1 方案（M2）**：明确选方案 A（去重 + 去冗余 `syncPaintState` + 复用 `isCellButtonHit`）或方案 B（新增 `painter.invalidateRegions` 单次 paint 多区域），删除模糊的「统一失效」表述。
3. **修正 P0-8 定级与 P0-6 范围（F-Mi5、F-Mi6）**：P0-8 保持 P0；P0-6 删「跨 pass 复用」（且全文不得出现不存在的 `beginSpanFrame` 符号）。
4. **补齐行为保护硬约束（F-Mi16、F-Mi17、F-Mi18）**：
   - P0-1 模板写 `cell.text ?? col.placeholder ?? injected`。
   - P0-3 保持 falsy max 全量、负/小数 max 同 `slice` 的精确语义；P1-3 二分 `hi = L − 1`。
   - §5.1 ③ 合并工厂保留 4 个原导出名与 `compile` 签名。
5. **修正静态元信息与共享层清单（F-Mi8、F-Mi9、F-Mi10、F-Mi11）**：
   - 明确 `progress` 元信息落点（含 `progress` 的 4 处清单一一覆盖）；6 处类型硬编码按形态分类处置（补 `use-tree-rows.js` L95）。
   - `utils.js` 涉及文件补 `paint-header.js`；`viewportColX`/`viewportRowY` 指定下沉 `ex/shared/`。

### 优先级 P1 — 方案完整性与可验证性修订（同批完成，不阻塞方案评审复审通过）

6. **修正事实表述（F-Mi3、F-Mi4）**：P0-2 收窄到 list.js dots join 与 canvas title 字段；P0-5 删「恒成立」改准确条件描述。
7. **收敛 P1-6 范围（F-Mi7）**：只对 `imageCache` 做 LRU，measure 缓存维持现状。
8. **重排批次（F-Mi15）**：第一批拆 1a（缺陷 + 局部微优化）/ 1b（`paintClippedPipeline` 与 `paintBodyRow` 结构合并），1b 前采集冻结基线。
9. **补设计边界与决策记录（F-Mi13）**：写清收敛级别 `standard`、非目标、暂缓/待决清单与 `[已决]` compile 原始列契约。
10. **性能基线前置与行号重标（U1、F-Mi14）**：§7 benchmark 验证写明「优化前先采基线」；全文行号按符号锚点核对重标。

## 6. 两轮核验范围与证据汇总

| 核验对象 | 核验方式与范围 | 证据 |
|---|---|---|
| §3 B1–B9 | 两轮均逐条对源码穷尽核查；B1 经两个独立脚本复现；B2/B3/B4 经 T02 脚本正反双向验证 | T01 `verify-b1.mjs`（本次复跑退出码 1 = 缺陷复现成功）；T02 `verify-peer.mjs`（本次复跑退出码 0，21 项 PASS） |
| §4.1 P0-1~P0-8 | 两轮均逐条对源码穷尽核查；P0-2/P0-3 经 T02 脚本实测（tag 短路 0 次 join、list dots join 1 次、`render.count` 6 组 max 全部等于 `items.length`） | 同上 |
| §4.2 P1-1~P1-7、§4.3 P2 11 项 | 两轮均逐条对源码静态核查循环/调用结构：穷尽 | T01/T02 `output.md` 详述所列文件与行号 |
| §5.1 共享层、§5.2 内部去重 | 两轮穷尽核查；类型硬编码清单经 T02 全量 grep 计数（6 处）；自检直引 `column-types` 导出名完整清单为**抽样**（`cell-painters.js` L1351/L1566） | T02 `output.md`「核验范围」节 |
| §2 约束表 10 项、§7 自检模块与 benchmark 页 | 两轮均核实依据文件与自检模块存在：穷尽 | 同上 |
| 性能收益量级（U1）、demo 页行为级回归 | **未查**（设计评审无实现产物，未跑耗时基准与浏览器交互回归） | 两轮 `output.md` 一致声明 |
