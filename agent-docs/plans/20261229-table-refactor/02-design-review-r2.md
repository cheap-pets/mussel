# table / table-ex 联合重构方案（02-design.md）第二轮审核报告

## 1. 元信息与轮次承接

| 项目 | 内容 |
|---|---|
| 报告性质 | 第二轮复审报告（修订版方案复审，本报告为 T06 复审结果的汇总交付） |
| 评审对象 | `agent-docs/plans/20261229-table-refactor/02-design.md`（2026-12-30 修订版，含收敛级别 `standard`、§1 设计边界与决策记录等） |
| 代码基线 | 工作区 HEAD `111b8e7`，`src/components/table/` 无未提交改动（前轮引用源码行号未漂移） |
| 复审任务 / 槽位 | `T06-review-primary`，槽位 `primary`（隔离 `blind`，角色 `just-enough`，`rework-of=T02`）<br>产物：`.jobs/20261229-table-refactor-design-review/tasks/T06-review-primary/output.md` |
| 本报告编写 | 任务 `T08-report-adv-exec`，槽位 `adv-exec`（`exec` 协议态） |
| 评审结论 | **VERDICT: PASS** — Blocker 0 \| Major 0 \| Minor 4（Mi19–Mi22，均为修订新引入/残留的低风险问题） \| UNVERIFIED 0 |
| 与 r1 报告的关系 | 本报告承接 `02-design-review.md`（r1 报告，由 `T04-report-adv-exec` 汇总 T01/T02 首轮与独立复审结论，VERDICT: REJECT）。<br>r1 合并去重后索引共 **21 条**（Major 2 / Minor 18 / UNVERIFIED 1，编号 M1、M2、F-Mi1–F-Mi18、U1），其评审基线 T02 索引编号为 M1、M2、Mi1–Mi18、U1（一一对应，`F-Mi<n>` ↔ T02 `Mi<n>`）。<br>作者据此修订 `02-design.md` 后，T06 对 T02 索引 21 条逐条复审：**全部闭环**（M1/M2 及 Mi1–Mi18 均已修复，U1 转为执行前基线门禁），原 REJECT 的 2 条 Major 阻塞项已消除；修订过程另引入 4 条 Minor（Mi19–Mi22），不阻塞进入执行。 |
| r1 决策映射修正 | r1 §4.1 M1 中「B3 `tag.js`、B4 `check.js` 编号」沿用了旧版缺陷表序号；修订后 §3.1 已重排缺陷编号（B1 跨列 span、B2 tag `null` 崩溃、B3 选中 key 比较不一致、B4 `fixedLeftColumns` 不触发固定宽重算、B5 `mappings.js` 原型键污染），旧 B5→B2、旧 B6→B3、旧 B7→B4、旧 B8→C2、旧 B9→C3、旧 B2/B3/B4→C1、`mappings.js` 升级为新 B5。 |

### 核验证据（本轮报告编写时复跑确认）

- 复跑 T06 `node .jobs/20261229-table-refactor-design-review/tasks/T06-review-primary/tmp/verify/verify-recheck.mjs`：**退出码 0**，全部断言成立（141/141 行号锚点命中、B1/B2/B5 缺陷复现及 B5 补丁副本 6 项语义断言、`ex/` 内 `.title` 读取点 9 处全量扫描、B4/P1-1 前提断言等），日志存于 `.jobs/20261229-table-refactor-design-review/tasks/T08-report-adv-exec/tmp/verify-recheck.log`。
- T06 另复跑 T02 `verify-peer.mjs`：退出码 0，19 项 PASS（日志 `.jobs/20261229-table-refactor-design-review/tasks/T06-review-primary/tmp/t02-peer-rerun.log`）。

## 2. 最终审核结论

- **整体 VERDICT：PASS — 方案可进入执行。**
- **理由**：
  1. r1 两条 Major 阻塞项已按建议彻底修正：M1 纠正了 B2/B3/B4 误报与 `column-prepare.js` 反向泄漏风险，明确「`type.compile` 入参恒为原始列」硬约束；M2 放弃不可达的「一次 `syncPaintState()` 统一失效 / 6→1 次重绘」预期，改采范围收窄的方案 A。
  2. 原 18 条 Minor 全部在修订文本中落地（含第一批拆 1a/1b、`progress` 元信息落点、保留 4 个列类型导出名、`placeholder` 三级兜底、`max` 精确语义、B5 升级缺陷修复等）。
  3. 唯一 UNVERIFIED 项 U1（性能收益量级未实测）已妥善处理：全文删除未实证的倍数/条数收益主张，仅保留已核实的静态结构事实；基线采集前移为**第一批代码修改前置门禁**（见 §5）。
  4. 修订新引入/残留的 4 条 Minor（Mi19–Mi22）均为清单遗漏、实施约束表述不全或行号范围小偏差，不涉及架构方向或行为契约反转，可在动手改代码前顺手补入方案文本（合计数行改动），无需再走一轮方案复审。
- **进入执行的前置动作（低成本、非复审阻塞）**：建议执行者在开始第一批 1a 前，先把 §4 四条 Mi19–Mi22 最小修订补进 `02-design.md`；若直接按本报告 §4 的「执行时处理建议」施工亦可达到同等效果。

## 3. 前轮 21 条问题逐条闭环核验结果

> 编号说明：下表「T02 ID」与 r1 报告「最终编号」一一对应（r1 `F-Mi<n>` = T02 `Mi<n>`）；r1 U1 同 T02 U1。

### 3.1 Major（2 条）与 UNVERIFIED 转门禁（1 条）

| T02 ID（r1 ID） | 前轮问题 | 修订后位置 | 闭环结论 | 核验要点 |
|---|---|---|---|---|
| M1（M1） | B2/B3/B4 误报；`column-prepare.js` 若改 compile 入参反向引入包装列泄漏 | §3.2 复核说明 + C1；§2 `type.compile` 原始列契约行；§5.1 `column-prepare.js` 硬约束；§1.2 [已决]；§6 1a 补测 + §7 防回归 | **已修复** | 双端 compile 入参核实为原始列（`base/table.vue` L200 `type.compile(el, true)`、`cell-content.js` L41 `type.compile(column)`）；`tag.js`/`check.js` emit 直传 `column`、`list.js`/`button.js` 有 `_raw` 回落（C1 表述准确）；脚本复跑 payload 原始引用与反向泄漏断言 PASS。最小修复 4 项（移出缺陷清单、compile 契约硬约束、防回归断言、纠正 `button.js`/`list.js` 注释）全部落地。 |
| M2（M2） | P1-1「一次 `syncPaintState()` 统一失效」在现 painter 机制下不可达 | §4.2 P1-1 方案 A；§1.2 [已决] A / [暂缓] B | **已修复** | `use-paint-state.js` L115-L119 `invalidate` = `syncPaintState()` + `immediate: true`，`painter.js` L359/L383 多区域合并与 immediate 直接 apply 核实属实；设计已删「6→1」重绘预期并注明不承诺单次 `paint()`，改为「复用 `isCellButtonHit` + 去冗余 `syncPaintState` + 区域去重后逐区域 immediate 失效」。复用 `isCellButtonHit` 的求值位置需补约束，见 Mi20（Minor，不推翻 M2 闭环）。 |
| U1（U1） | 性能收益量级主张未实测、缺基线数据 | §4 头注「收益量级尚属 `UNVERIFIED`」；§7 前置性能基线；§1.1 目标 2；§1.2 [暂缓] 方案 B 视实测 | **已处置（转为执行前基线门禁）** | 全文已无「数千~数万」「高收益」类量级主张，仅保留静态结构事实（O(m²) 无上界、约 61 次 `getComputedStyle` 为静态计数）；性能基线采集（`table-ex-benchmark`）前移为**第一批代码修改前置门禁**，归入执行期跟踪，不再作为设计期 UNVERIFIED 项。 |

### 3.2 Minor（18 条）

| T02 ID（r1 ID） | 前轮问题简述 | 修订后位置 | 闭环结论 | 核验要点 |
|---|---|---|---|---|
| Mi1（F-Mi1） | B9/B8 非可观察缺陷 | C3 / C2（§3.2 非缺陷清理） | 已修复 | `hit-test.js`/`paint-utils.js` 差异仅在末列固定且 `scrollLeft > 0` 时成立、`beyondCols` 不可达；`cancelScrolling` 仅写 `scrolling.value`。C2 入 1a 卫生清理，C3 入第三批。 |
| Mi2（F-Mi2） | B7 修复缺触发、仅覆盖 N→0 | B4（§3.1 缺陷表） | 已修复 | `table.vue` 仅模板 `@sizechange="onResize"` 两处触发、无 `fixedLeftColumns` watch（脚本核实）；B4 写明 `watch(() => props.fixedLeftColumns, updateFixedColumnsWidth, { flush: 'post' })` 及有/无 `th.last-fixed-col` 两分支，覆盖 N→0 与 N→M。 |
| Mi3（F-Mi3） | P0-2 对 `tag.js` 判定过强 | P0-2 | 已修复（清单残留见 Mi19） | `tag.js` L45/L77 `showTitle &&` 短路属实；`cell-content.js` L133 丢弃 `title`；`ex/` 全量 9 处 `.title` 读取均不消费 render 产物。但修复清单漏列 `tag.js` canvas 分支，另记 Mi19。 |
| Mi4（F-Mi4） | P0-5「恒成立」表述过强 | P0-5 | 已修复 | 改为「未横滚且起点列位于固定区右侧」并附反例；`paintFixedArea`（`paint-body.js` L324-L342）范围在 `[0, fixedWidth)` 内核实属实。 |
| Mi5（F-Mi5） | P0-8 不应降级 | P0-8；§1.2 [已决] | 已修复 | `tag.js` `max` 无钳制，`_maxItems` 仅作用于 `drawLinkItems`，`tagOverflowPlanOf` 循环内 join 属实；改为循环后对最终 `plan.shown` 生成一次 title，语义等价，保持 P0。 |
| Mi6（F-Mi6） | P0-6 删跨 pass 复用与 `beginSpanFrame` | P0-6；§1.2 [已决] | 已修复 | 设计全文无 `beginSpanFrame`（脚本断言通过）；仓库仅 `paint-body.js` L17 有 `endSpanFrame`。 |
| Mi7（F-Mi7） | P1-6 LRU 仅限 `imageCache` | P1-6；§1.2 [已决] | 已修复 | `theme.js` L190-L206 `has + get` 两次查找属实；`demo/src` 无自检依赖「超限整体清空」行为。 |
| Mi8（F-Mi8） | `progress` 元信息落点与 4 处清单 | §5.1 ④ | 已修复 | `column-types/index.js` L24-L41 确无 `progress`；含 `progress` 的 4 处清单（`row-geometry.js` L78、`cell-content.js` L17、`editor-resolve.js` L10-L11、`cell-selection.js` L11）逐处核实；指定 ex 侧描述表 + 统一查询函数。 |
| Mi9（F-Mi9） | 硬编码清单 5→6 处并标形态 | §5.1 ④ | 已修复（完整性另见 Mi21） | 补第 6 处 `use-tree-rows.js` L95；`cell-painters.js` L174/L202 内联判定与 L119/L125 `canvasKind` 分发已按形态区分标注。 |
| Mi10（F-Mi10） | 漏 `paint-header.js` 勾选列判定 | §5.1 `utils.js` 行；§6 第二批 | 已修复 | `paint-header.js` L111-L113 `isHeaderCheckColumn` 与 `click-resolve.js` L38-L46、模板 L22 三份同式核实。 |
| Mi11（F-Mi11） | `viewportColX/Y` 收口位置与依赖方向 | §5.2「防成环小函数下沉」；§7 知识库同步 | 已修复 | 指定下沉 `ex/shared/`（`SHARED --> ∅`）；结构图无新增 `SPANS → PAINT` 边。 |
| Mi12（F-Mi12） | `mappings.js` 两处 + 升级缺陷 | B5（§3.1）；§1.1 目标 1；§6 1a + 补测 | 已修复 | 脚本复现 3 项原型键缺陷；补丁副本两处改 `Object.create(null)` 后 6 项语义断言全过（含 `isObject(null 原型)` 仍 true、`selectOptionsFromMappings` 不变）。 |
| Mi13（F-Mi13） | 缺设计边界与决策记录 | §1.1 / §1.2 | 已修复 | 收敛级别 `standard`、目标 3 条、非目标 4 条、决策记录 6 [已决] / 3 [暂缓] / 1 [待决] 齐备，覆盖 T02 点名项。 |
| Mi14（F-Mi14） | 行号漂移 | 全文「符号锚点（当前行号）」 | 已修复（3 处范围残留见 Mi22） | 脚本逐条核对 141 条行号锚点全部命中；仅 3 处行号区间文字有偏差，另记 Mi22。 |
| Mi15（F-Mi15） | 第一批拆 1a/1b | §6 第一批 1a / 1b | 已修复 | `paintClippedPipeline` 提取与 `paintBodyRow` 合并、P0-7 移入 1b；1b 前按 `table-ex-refactor-frozen-probe.md` 采集基线（文件已核实存在）；P0-5 守卫留 1a。 |
| Mi16（F-Mi16） | P1-3 `hi = L − 1` / P0-3 `max` 语义 | P1-3 / P0-3 | 已修复 | `text-wrap.js` L196-L204 强制首字符逻辑核实；P0-3 写明 `max > 0 && Number.isInteger(max)` 才 `break`；复跑 6 组 `max` 均 `count === items.length`。 |
| Mi17（F-Mi17） | P0-1 列级 `placeholder` 优先 | P0-1 硬约束；§7 | 已修复 | 模板兜底写 `cell.text ?? cell.col.placeholder ?? injectedPlaceholder`，与 `cell-painters.js` L220 三级顺序一致。 |
| Mi18（F-Mi18） | 保留 4 个导出名 | §5.1 ③ 硬约束；§6 第二批 | 已修复 | `column-types/index.js` L8-L9 直引 4 符号、自检 `self-checks/cell-painters.js` L56 直引 `NumberColumn`，设计已写保留原导出名与 `compile(column, dom)` 签名硬约束。 |

**汇总**：T02 索引 21 条中，已修复 20 条（Major 2 + Minor 18）、转为执行前基线门禁闭环处置 1 条（U1）；未修复 0 条、不适用 0 条。其中 Mi3 / Mi9 / Mi14 的主体修订已达成闭环，各自的局部遗漏另立 Mi19 / Mi21 / Mi22 跟踪，不重新打开前轮条目。

## 4. 修订引入的 4 条 Minor（Mi19–Mi22）与执行时处理建议

统计: Blocker 0 | Major 0 | Minor 4 | UNVERIFIED 0

| 编号 | 位置 | 问题摘要 | 最小修订（方案文本） | 执行时处理建议 |
|---|---|---|---|---|
| Mi19 | §4.1 P0-2 修复清单 | 清单只列 `text.js` / `list.js` / `icon.js`，漏 `tag.js` canvas 分支 L45（dots join）/ L55（caption）的 `title` 构造。`dom=false` 时 `title` 无消费者（`ex/` 9 处 `.title` 读取均不读它）；`showTitle &&` 只覆盖 `title: false`，`title: true` 的 tag 列在 table-ex 每次 render 仍做死 join。 | P0-2 跳过 `title` 字段的清单补 `tag.js`（L45/L55），或写明保留理由。 | 在 P0-2 实施（第一批 1a）时，`dom=false` 分支直接跳过 `tag.js` L45/L55 的 `title` 计算（包括 dots `map+join`），保留 `dom=true` 与既有 `showTitle` 行为不变；补一条 `title: true` tag 列的验证。 |
| Mi20 | §4.1 P1-1 方案 A | 「在 `onPointerMove` 内复用 `isCellButtonHit` 布尔结果」未定求值位置：`updateCellButtonHover`（`use-pointer.js` L210）受 `props.hoverMode !== 'none'` 门控，`applyItemCursor`（L240-L264）不受门控。若在门控内求值再复用，`hoverMode: 'none'` 下格按钮光标由 pointer 退化为 default。 | 写明：在 `onPointerMove` 顶层按 `!hit.isHeader && hit.resizeCol < 0` 求值一次 `isCellButtonHit` 并下传；`updateCellButtonHover` 仅对自身状态保留 `hoverMode` 门控。 | 实施 P1-1（第二批）时务必把 `isCellButtonHit` 提升到 `onPointerMove` 顶层统一求值一次（门控条件与现有光标/按钮 hover 命中条件对齐），将结果传给 `updateCellButtonHover` 和 `applyItemCursor`；用 `hoverMode: 'none'` 与默认模式分别验证格按钮 hover 与光标。 |
| Mi21 | §5.1 ④ 类型名硬编码盘点 | 6 处主清单 + 「另有同源辅助判断」仍漏：`editor-resolve.js` L62（`typeName === 'text'`）、L127/L166（`number`/`currency`），`cell-content.js` L65（`isPlainTextColumn`），`layout.js` L33/L35（缺省 `'text'`/`'_fallback'`）。现 6 个元信息键无 numeric / plainText 语义。 | 将上述 4 文件 6 处补入「另有同源辅助判断」保留清单（保持内联不改），无需为此扩元信息键。 | 第二批做 §5.1 ④ 元信息替换时，**只替换已列明的 6 处**，上述 numeric / plainText / 缺省回退判定保持内联原样，不要顺手抽象或改动；若未来确需收口再单独立项。 |
| Mi22 | §4.1 P0-3 / §4.2 P1-2 / §5.2 | 3 处行号区间残留偏差：`render.count` 写 L137-L150（实为 L142-L154）；`applyTreeToggle` 写 L140-L181（实为 L140-L177，L181 已是 `expandAll`）；`cell-button.js`「L20 内联」（L20 为函数签名，内联矩形判定实为 L33-L36）。 | 按实际行号改写 3 处区间。 | 实施时一律以**符号锚点**定位而非死背行号区间：P0-3 找 `render.count` 渲染循环，P1-2 找 `applyTreeToggle` 函数体，§5.2 找 `cell-button.js` 内 `isCellButtonHit` 中的内联矩形判断。 |

> 上述 Mi20 求值位置约束与 Mi21「其余保留内联」两条决策，建议在补入 `02-design.md` 时同步追加到 §1.2 决策记录（[已决]），避免后续执行者再次踩到门控或过度抽象的坑。

## 5. 进入执行的注意事项（按批次）

1. **性能基线前置门禁（U1 闭环要求，第一批 1a 动工前必做）**：
   - 先按 `agent-docs/knowledge/project/table-ex-performance-profiling.md` 与 `demo/src/data/table-ex-benchmark/`（`demo/README.md` L61）在优化前采集基线：`measureText` / `setTransform` 调用计数、`lastPaint.elapsed`、`lastRelayout`、单次 pointermove 重绘次数等。
   - 1b（热路径结构合并）前另按 `agent-docs/knowledge/project/table-ex-refactor-frozen-probe.md` 采集冻结基线，独立提交以便回归归因。
   - 收益量级仍以实测为准；P2 与争议项（如方案 B `invalidateRegions`）按基线对比结果决定是否推进，不凭结构直觉宣称倍数收益。
2. **行为硬约束（不可因重构改变语义）**：
   - `type.compile` 入参恒为原始用户列（base 与 ex 一致）；`tag`/`check`/`link` 事件 `column === 原始列` 属防回归断言（现状即通过），不得借 `column-prepare.js` 把包装列传进 compile。
   - P0-1 模板兜底顺序恒为 `cell.text ?? cell.col.placeholder ?? injectedPlaceholder`。
   - P0-3 `render.count` 保持 falsy 全量、其余按 `slice(0, max)` 长度的既有语义（仅对 `max > 0 && Number.isInteger(max)` 提前 break）；P1-3 二分上界 `hi = L − 1` 并处理强取首字符分支。
   - P1-6 仅 `imageCache` 改 LRU，measure 缓存维持现状；P0-8 保持 P0 且改为对最终 `plan.shown` 生成一次 title。
3. **导出名与模块边界**：
   - 合并 `number.js` / `date.js` 工厂时必须保留 `NumberColumn` / `CurrencyColumn` / `DateColumn` / `DateTimeColumn` 导出名及 `compile(column, dom)` 签名（自检与 `column-types/index.js` 直引）。
   - 跨模块共用的小函数（`viewportColX` / `viewportRowY`、`blankTail` 等）下沉 `ex/shared/`，严禁新增 `SPANS → PAINT` 或 `EGEO → PAINT` 反向依赖边；§5.2 魔数优先复用 `ex/shared/constants.js` 已有的 `ROW_HEIGHT_FALLBACK` 与 `text-wrap.js` 的 `MAX_LINES_LIMIT`。
4. **非目标与暂缓项不要顺手做**：scss 阴影改色、大文件拆分、`painter.invalidateRegions` 新增 API、`column-prepare.js` 额外重构等已列 [暂缓]/非目标项，未获确认前不纳入本批实施。
5. **验证入口**：使用 `self-checks/` 既有自检（含 L177-L194 14 项期望表、注意补 `check`/`rec_no` 相关用例时同步期望表）与 demo 页面（3000 端口 watch 服务）做交互回归；B1–B5 每项缺陷补对应自检用例（B5 注意 `'__proto__'` 键需用 `Object.create(null)` 或 `Object.defineProperty` 构造，避免字面量语法本身改写原型导致测试假阳性）。

## 6. 核验范围

- T02 索引 21 条闭环结论与 T06 复审记录、修订版 `02-design.md` 章节落点一致性：穷尽（逐条比对 T06 `output.md` 与 `02-design.md` 目录/锚点）
- 前轮问题源码级事实与行号锚点、B1/B2/B5 复现、`ex/` `.title` 扫描：穷尽（T06 脚本核验；本报告编写时原样复跑 `verify-recheck.mjs`，退出码 0）
- Mi19–Mi22 定位与最小修复建议：穷尽（沿用 T06 全量 grep 与源码核对结论）
- B4 `flush: 'post'` 时序、P1-1 方案 A 去重后单次 `paint()` 等价性：抽样（T06 静态推断，未起 Vue 运行时实测，列为执行期回归关注点）
- 性能收益量级与 demo 页行为级交互回归：未查（设计复审无实现产物；性能量级由 U1 前置基线门禁在执行期覆盖）
