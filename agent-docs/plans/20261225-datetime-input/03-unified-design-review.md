# 修订报告：《DatetimeInput 统一设计方案》评审结论

> 评审对象：[03-unified-design.md](./03-unified-design.md)（基线，整合 02 结论）；[02-design.md](./02-design.md) 仅作对照。
> 方式：静态核对源码（design 评审，未运行 demo）。

## 结论摘要

- **VERDICT：REJECT**（按当前文档直接实施会引入缺陷，需按本报告修订后重审）
- **问题总数：9** — Major **2** 项、Minor **7** 项，无 Blocker。
- 总体判断：尺寸算术、事件约定、占位与步进算法等核心内容已核对无误，方案主体可落地；但存在 2 个会导致功能缺陷的 Major 问题（时间轮定位失效、表单校验不联动），必须先修订；Minor 项为描述缺失、表述矛盾或待实测结论，修订成本低。

---

## Major（必须修订）

### M1 收起期间外部改值后，时间轮不跟随

- **严重程度**：Major
- **方案位置**：03-unified-design.md §2.6「状态与读写逻辑」（`reset()` 触发时机）、§2.5 第 5 点（定位时机）、§四「已有值展开」边界条目
- **问题描述**：`reset()` 仅在 `@dropdown:show`、`watch(model)`、提交后触发。面板收起时 `watch(model)` 同样会触发，把 `draftTime` 改写为新值；但此时面板处于 `display: none`（`dropdown-panel.vue` 为 `v-show`），`time-picker.vue#watch(model)` 触发的 `nextTick(updatePosition)` 经 `debounce(100)` 执行时没有可滚动的盒子，`scrollTo` 直接失效。再次展开时 `draftTime` 值已不再变化，`time-picker` 收不到 model 变化通知，时间轮停留在旧位置，与草稿值、底部预览不一致。触发路径为「已有值 → 收起 → 外部写入新时间（表单回填、联动赋值）→ 再展开」，属高频主路径。
- **修订建议**：
  1. `datetime-input.vue` 模板中给 `<time-picker>` 加 `ref`，在 `@dropdown:show` 中先 `reset()` 再调用 `picker?.updatePosition()`（写法同 `time-input.vue:9`），保证每次展开都重新定位。
  2. §2.5 第 5 点的二选一表述定为「保留防抖保护」，删去「先判断 `clientHeight > 0`」备选——该守卫会让隐藏期间的 `updatePosition` 直接返回，反而使展开时更不会补定位。

### M2 缺少 `useFieldModel`，表单校验不联动

- **严重程度**：Major
- **方案位置**：03-unified-design.md §2.6「Props 与事件」（事件行「通过 `defineModel`」）、「状态与读写逻辑」（`model` 来源）
- **问题描述**：仓库内兄弟输入组件 `date-input.vue:127`、`time-input.vue:49`、`date-range-input.vue` 均通过 `useFieldModel(rawModel).modelProxy` 取模型，写入后触发 `formField` 的 debounce 校验（见 `validation.js#useFieldModel`）。03 仅写了 `defineModel`，状态代码中 `model` 来源未说明。后果：在 `mu-form-field` 带校验规则的表单中，点「确定」/「现在」或手输后不触发校验，与兄弟输入组件行为不一致。
- **修订建议**：明确写为 `const model = useFieldModel(rawModel).modelProxy`，所有写入 `model` 的路径（「现在」、确定、手输）均走该 proxy；`watch` 监听 `rawModel`。

---

## Minor（建议修订，成本低）

### m1 两列时冒号分隔符位置错误

- **严重程度**：Minor
- **方案位置**：03-unified-design.md §2.5 第 1 点（可选列，冒号随列数动态渲染）；参照 `time-picker.vue` 的 `.mu-time-picker__flag` 现有实现
- **问题描述**：冒号定位依赖 `.mu-time-picker__flag > :first-child { margin-inline: auto }` 与 `> :last-child { margin-right: auto }` 分配剩余空间：3 列 2 个冒号时 3 个 auto margin 各占 1/3，冒号落在 1/3、2/3 处，正确；但 2 列只剩 1 个 `<span>` 时同时命中两条规则，左右各一个 auto 使冒号居中于 1/2，而实际列边界在 1/3，分隔符错位。影响 `time-input` `second-step="0"` 与 `datetime-input` `HH:mm` 模式。现状列不隐藏故无此问题，属本次改动引入。
- **修订建议**：冒号改为绝对定位 `left: calc(100% / 列数 * i)`，或 flag 改用与列等宽的 grid 布局放置分隔符。

### m2 CSS 变量交付方式未写

- **严重程度**：Minor
- **方案位置**：03-unified-design.md §2.6「网格定义」（`--time-cols`）、§2.5 第 2 点（`--rows`）
- **问题描述**：`.mu-datetime-dropdown` 是 Teleport 后的 `.mu-dropdown-panel` 元素（class 由 `dropdown-wrapper.js:65` 传入），`datetime-input` 模板内无法直接在该元素上写 style。`--time-cols` 如何到达面板、`.mu-datetime-dropdown` 的 grid 规则写在哪个文件，文档均未说明，实施者无法照做。
- **修订建议**：`--time-cols` 经 `:dropdown-style="{ '--time-cols': columns.length }"` 传入（`dropdownStyle` 已存在，`dropdown-panel.vue:9` 会合并 `$attrs.style`）；`--rows` 以内联 style 绑在 `<time-picker>` 根元素；grid 规则写在 `datetime-input.vue` 的 `<style>` 中。

### m3 「今日」/「现在」禁用判定与 `presentDisabled` 的 props 形态

- **严重程度**：Minor
- **方案位置**：03-unified-design.md §2.6「提交守卫」
- **问题描述**：`core = useDateCore(draftDate, reactive({ ... }))` 只接 `valueType` / `min` / `max`，而「现在」禁用写为 `isValueOutOfRange(todayObj, 'date', props)` —— `props` 是组件 props（含 `min` / `max`），本身可用；但「与『今日』同源」的表述未指明是同一个 computed，且 `date-input` 中「今日」禁用态是组件自算的（`date-input.vue:188`），并不在 `useDateCore` 内，照文档字面实现可能产生两份判定。
- **修订建议**：明确写为 `presentDisabled = nowDisabled = isValueOutOfRange(todayObj, 'date', props)`，两个入口共用一个 computed。

### m4 手输路径沿用既有缺陷，设计描述偏乐观

- **严重程度**：Minor
- **方案位置**：03-unified-design.md §2.6「`editable` 手输路径（`comboValue.set`）」
- **问题描述**：两点现状缺陷会原样带入：
  1. `combo-wrapper.vue:116#syncInput` 直接写 `inputRef.value.value = model.value ?? ''`，`valueType='date'`（默认）时写入的是 `Date.toString()` 而非格式化文本（`date-input` 现状相同，非本任务引入）；
  2. 输入过程中部分合法串（如 `2026-12-2`）会被 `toDate` 解析成功并写入 model，`v-model` 随即把输入框改写为格式化值，打断输入（`date-input` 现状相同）。
  03 写「由 `wrapper.syncInput()` 回显」显得回显格式可靠，与实际不符。
- **修订建议**：不改 `combo-wrapper`（非目标范围内文件）；03 中「由 `wrapper.syncInput()` 回显」改为「沿用 `date-input` 既有行为」，验证计划不承诺 Date 模型下回显格式正确。

### m5 `new Date('yyyy-MM-dd HH:mm:ss')` 的 Safari 结论无证据

- **严重程度**：Minor
- **方案位置**：02-design.md §3「读取 / 提交路径」；03-unified-design.md §四「`editable` 手输 `'2026-12-25'`」边界条目
- **问题描述**：`valueType='string'` 或手输日期时间都走 `toDate` → `new Date(str)`，且非 ISO 格式。02 称「Safari 20 可解析」，该版本号不存在，也无实测记录。自定义 `valueFormat`（如 `yyyy/MM/dd HH:mm`）同样依赖浏览器宽松解析，Safari 上可能返回 `Invalid Date`。
- **修订建议**：该项标为待验证，demo 验证时在 Safari 实测一次；若失败则在 `parseInputDate` 中增加按 `valueFormat` 的手动解析（不改 `src/utils/date.js`）。

### m6 week-picker 根因「样式表顺序覆盖」未实测

- **严重程度**：Minor
- **方案位置**：03-unified-design.md §2.3「问题根因」
- **问题描述**：`.mu-week-picker__body { column-gap: 0 }` 与 `.mu-date-grid { gap }` 同特异性（均为 `(0,1,0)`）的判断正确，但哪方胜出取决于打包后样式顺序，文档未附 computed style 证据，「导致实际仍存在 4px 列间距」目前是推断。
- **修订建议**：不改方案——行容器方案本身不依赖该结论，可照常实施；仅要求实施前在 demo 取一次 `.mu-week-picker__body` 的 `column-gap` 计算值，写入验证记录即可。

### m7 文案自相矛盾：time-input「默认外观不变」

- **严重程度**：Minor
- **方案位置**：03-unified-design.md 决策记录「`time-input` 默认尺寸不动，`datetime-input` 内部单独收窄列宽」、§五 §1.1 对照表「默认外观不变」备注；与 §1.1「顶栏底色 / 圆角 / 字号」`14px → 12px` 一行冲突
- **问题描述**：表头字号统一为 `12px` 是 `time-input` 可见的外观变化，与「默认外观不变」「默认尺寸不动」的表述自相矛盾，读者无法判断 `time-input` 到底变不变。
- **修订建议**：表述统一改为「宽高不变，表头字号统一为 12px」。

---

## 已核对无问题的要点

以下内容经静态核对与方案一致，无需修改：

- 尺寸算术：`236 = 32+4+28+164+8`；`264 = 32+192+24+8+8`；`428/376/324 = 260 + 52n + 4 + 8`；面板宽高含边框的前提成立（`root.scss:167` `box-sizing: border-box`）。
- `tool-size="small"` 生效链路：`button.js:92` + `button.scss:41` + `p-half` 得 `32px`；`.mu-toolbar` 按钮 `padding: 0 11px` 被 `.mu-date-dropdown` 下更高特异性规则覆盖。
- `calendar.vue` 月份下拉复用 `.mu-date-dropdown`，无内联宽度冲突，`width: 268px` 生效。
- 下拉面板默认插槽内容直接挂在面板元素下，`.mu-date-dropdown` / `.mu-datetime-dropdown` 的子选择器与 grid 自动放置成立。
- `useDateCore` 接 `draftDate`：`modelProxy` getter 经 `toDate`，`updateModelValue` 写零点 Date（`date-core.js:99`），与「草稿日期一律零点」一致。
- 事件：`inputEmits`（`input.js:23`）无 `change` / `clear`，「仅保留 `update:modelValue`」与现状一致，03 推翻 02 的结论正确。
- 时间轮占位数 `(rows - 1) / 2` 与 `syncFromScroll` 钳位：首尾数据项可正确居中，7 行时首项不被裁切。
- `minuteStep` / `secondStep` 合法值 `0,1,5,10,15,30` 均整除 60，`Math.ceil(60 / step)` 无尾项问题。

## 待验证项（静态推导，demo 实测确认）

- 所有像素尺寸、两列冒号位置（m1）、week-picker `column-gap` 实际生效值（m6）。
- Safari 对非 ISO 日期时间字符串的解析（m5）。
