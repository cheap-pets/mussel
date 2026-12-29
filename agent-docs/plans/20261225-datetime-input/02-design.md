# 设计：DatetimeInput 日期时间输入

## 设计边界
- 目标 / 成功标准：
  - 新增 `MuDatetimeInput`，单个输入框选择「日期 + 时间」，下拉面板同时提供日期网格与时间轮。
  - 视觉沿用 `date-input`（工具栏、`.mu-date-grid`）与 `time-input`（`.mu-time-picker` 滚动列、选中带、底部「确定」）。
  - 支持 `dateProps`（`valueType` / `valueFormat` / `weekStartsOn` / `min` / `max`）与 `timeStepProp`（`minuteStep` / `secondStep`）。
  - 一次完整的「选日期 + 调时间」不超过：点日期 1 次 + 调时间 + 点「确定」1 次。
- 硬约束（仅限用户明确陈述）：
  - 参考现有 `date-input` 与 `time-input` 的样式。
  - 重点考虑操作方便、交互模式自然。
  - 遵循仓库约定：纯 JS、`<script setup>`、`--mu-*` 变量、禁用态用 `[disabled]` 属性、文案走 `t()`。
- 非目标：
  - 日期时间范围选择（datetime-range）。
  - 面板内手输日期 / 时间（输入框 `editable` 手输沿用 `date-input` 的 `blur` / `enter` 解析，不新增解析器）。
  - 不改动 `src/utils/date.js` 既有解析行为。
- 收敛级别：standard

## 决策记录
- [已决] 面板采用左日期 / 右时间并排，底部为预览与按钮 — 一屏可见、操作顺序（左 → 右）与 `yyyy-MM-dd HH:mm:ss` 一致；高度 278px，接近 `date-input` 下拉的 250px。上下堆叠虽仅 300px 宽，但高 474px，输入框位于视口下半部时下方放不下，而 `.mu-dropdown-panel` 为 `overflow: hidden`，「确定」会被裁掉。
- [已决] 草稿 + 「确定」提交 — 点日期、滚时间都只改草稿；关闭面板（点外部 / ESC）丢弃草稿。沿用 `time-input` 的提交模型。
- [已决] 点日期不收起面板 — `date-input` 点选即提交并收起；若沿用，「先选日期再调时间」会在点日期时被截断。
- [已决] 空值时不把今天当作隐式草稿日期，未选日期时「确定」禁用 — 与 `date-input` 空值不高亮一致；「今天 + 指定时间」走「今日」。
- [已决] 工具栏「今日」只换日期、保留时间、不收起；底部「现在」取当前时间并直接提交收起 — 对应 `date-input` 的「今日」直接提交。
- [已决] 底部左侧实时预览草稿完整值 — 提交前可确认，且下拉展开时输入框被面板遮挡 / 无焦点，预览是唯一完整反馈；空值时显示占位提示。
- [已决] 并排布局下时间轮为 7 行 × 28px — 撑满日期区高度（星期头 32 + 日期体 166 = 198px）；`time-input` 下拉内保持 5 行 × 32px 不变。
- [已决] `minuteStep` / `secondStep` 为 0 时隐藏对应列，显示格式随之为 `HH:mm` / `HH`，隐藏位按 0 提交 — 与 `time-picker` 步进为 0 取 `00` 的现有行为一致。
- [已决] `min` / `max` 含时间：日期格按日判定，时间轮按「高位贴边才限制低位」置灰；草稿越界时自动钳到最近可选值 — 逐项严格判定会使 min 为 09:30 时、当前 10:00 的「09 时」也被置灰，用户无法直接点到 09:30。
- [已决] `max` 时刻为 00:00:00 时视为含当天全天 — 沿用 `date-input` 的整天语义；`min` 为 00:00:00 即当天起点，无需特判。
- [已决] 载入值与「现在」的各列取最近步进值 — 时间轮只能表达步进网格上的值，否则显示与取值不一致。
- [已决] 草稿为空或越界时禁止提交 — 边界日当天在步进网格上可能没有任何可选值（钳位无解），此时不写出越界值。
- [已决] `useDateCore` 只接管草稿的日期部分，时间单独存草稿，提交时合并 — `useDateCore.updateModelValue` 写入 `new Date(year, month, date)`，会丢弃时间。
- [待确认] 并排 vs 上下堆叠 — 默认并排；用户试用原型后若更看重宽度则改堆叠，交互与状态逻辑不变，仅布局样式与时间轮行数不同。
- [待确认] 「现在」入口是否保留 — 默认保留（Element Plus / Ant Design 的 datetime 面板均有）；若业务以选择非当前时间为主可去掉，不影响其余设计。
- [暂缓] 键盘操作（方向键移动日期 / 时间、Enter 提交、ESC 取消）— 现有 `date-input` / `time-input` 亦未支持，待两者统一补齐。
- [暂缓] 移动端 / 触摸下手势 — 下拉面板体系未适配触摸，超出本任务。
- [已拒绝] 点日期即提交（沿用 `date-input` 行为）— 截断「先日期后时间」的主流顺序。
- [已拒绝] 实时提交（每次滚动即写 v-model，点外部关闭即生效）— 滚动过程产生大量中间值；`time-input` 已采用「确定」模型。
- [已拒绝] 工具栏横跨整个面板、把「今日」与翻月按钮放到最右 — 导航按钮会远离它所控制的日期网格。
- [已拒绝] 在 `use-date-grid.js` 内置时间逻辑 — 该 hook 只负责网格构建，时间不属于其职责。

---

## 现状分析

- `date-input.vue`：`combo-wrapper` + 工具栏（标题按钮切月份视图、「今X」、上下翻月）+ `date-picker` / `month-picker` 等子面板。点选日期经 `useDateCore.updateModelValue` 写入模型后 `wrapper.collapse()`。下拉 `.mu-date-dropdown` 为 `min-width: 300px; max-width: 400px; height: 250px`；300px 宽时工具栏 292×40、星期头 32、日期体 166。
- `time-input.vue`：`combo-wrapper` + `time-picker` + 底部「确定」。`editingTime` 为草稿，`watchEffect` 从 model 同步；「确定」才写 model 并收起。下拉宽度为 `anchor`。
- `time-picker.vue`：
  - 固定渲染时 / 分 / 秒三列，步进为 0 时该列只剩 `00`，并不隐藏（`time-input` demo 的说明「second-step 为 0 隐藏秒列」与实现不符）。
  - 首尾各 2 个空占位，`syncFromScroll` 把占位数写死为 2，仅适配 5 行 × 32px 的可视高度。
  - 选中带 `top: calc(var(--cell-height) * 2)`，同样只适配 5 行。
  - 无「某项不可选」的概念：`[disabled]` 仅用于空占位，且不改文字颜色。
  - 以 `internalChange` 标志区分「自身滚动回写」与「外部改值」。
- `date-core.js#updateModelValue` 写入 `new Date(value.year, value.month, value.date ?? 1)`，丢弃时间；越界判定按日粒度。
- `dropdown-panel.vue#updatePosition`：右侧空间不足时改为右对齐；上下都不够时放下方且不滚动，内容会被裁剪。
- `src/langs` 无「现在」及占位提示的文案键。

---

## 方案总览

1. 新增 `src/components/form/datetime-input.vue`：持有草稿（日期 + 时间），组合 `date-picker` / `month-picker` 与 `time-picker`，负责范围钳位与提交。
2. 新增 `src/components/calendar/time-options.js`：时间列的纯函数（列定义、格式、取整、越界判定、钳位），供 `datetime-input` 与 `time-picker` 共用。
3. 扩展 `time-picker.vue`：可选列、按可视行数计算占位、外部传入的禁用项、选中带居中。
4. `time-input.vue` 同步接入「步进为 0 隐藏列」，使实现与 demo 说明一致。
5. 新增 `Datetime.NOW`、`Datetime.NO_DATE` 文案；注册组件；补 demo 页与三处文档。

---

## 改动清单

| 文件 | 变更 | 说明 |
|------|------|------|
| `src/components/calendar/time-options.js` | 新增 | `buildTimeColumns` / `toTimeFormat` / `snapTime` / `isOptionDisabled` / `nearestTime` / `clampTime` |
| `src/components/calendar/time-picker.vue` | 修改 | 可选列、`rows`、`min` / `max`（时刻边界）、占位随行数、禁用项样式、选中带居中 |
| `src/components/form/datetime-input.vue` | 新增 | 面板、草稿状态、钳位、提交、快捷入口 |
| `src/components/form/time-input.vue` | 修改 | 步进为 0 时隐藏列（透传给 `time-picker`） |
| `src/components/form/index.js` | 修改 | 导出 `MuDatetimeInput` |
| `src/langs/zh.js`、`en.js` | 修改 | `Datetime.NOW`、`Datetime.NO_DATE` |
| `demo/src/form/datetime-input/` | 新增 | demo 页（`main-view.vue` + `main.js`） |
| `demo/src/catalog.js`、`demo/README.md` | 修改 | 登记页面与地址 |

无 `src/utils/date.js`、`date-core.js`、`use-date-grid.js`、`combo-wrapper.vue`、`dropdown-panel.vue` 改动。

---

## 详细设计

### 1. 面板布局

```
┌─ .mu-datetime-dropdown（496 × 278，padding 4，gap 4）──────────────┐
│ ┌ 工具栏 292×40 ────────────────┐ ┌ 时间表头 192×40 ┐ │
│ │ 2026 年 12 月 ⌄   今日   ⌃  ⌄ │ │  时    分    秒  │ │
│ └───────────────────────────────┘ └─────────────────┘ │
│ ┌ 日期区 292×198 ──────────────┐ ┌ 时间轮 192×196 ──┐ │
│ │ 日  一  二  三  四  五  六    │ │       10         │ │
│ │ 日期格（同 date-input）        │ │   09  30  00 ◀选中带 │
│ └──────────────────────────────┘ └──────────────────┘ │
│ ┌ 底部 488×24 ──────────────────────────────────────┐ │
│ │ 2026-12-25 09:30:00                  现在   [确定]  │ │
│ └────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────┘
```

- 外层 `display: grid`，列 `292px calc(64px * 列数)`，行 `auto 1fr auto`。
- 工具栏占第 1 行第 1 列；日期区占第 2 行第 1 列，固定高 198px，使日期格行高与 `date-input` 一致（5 行月 30px、6 行月约 24px）。
- 时间区跨第 1~2 行第 2 列，`align-self: center`：表头 40 + 间距 4 + 时间轮 196 = 240，在 242px 内上下各留 1px。
- 时间表头与工具栏同为 `bg-strong` + `radius-control`，高度 40px（`--mu-control-height-large`），形成贯通的头部带。
- 时间轮每列 64px，宽度随列数变化：3 列 496px、2 列 432px、1 列 368px。
- 底部为 flex 行：预览文案 `1fr`、「现在」（`text` / `small`）、「确定」（`color="primary"` / `small`），间距 `--mu-inline-spacing`。
- 暗色模式全部走既有变量，无新增颜色。

### 2. Props / 事件

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `v-model` | `Date \| String \| null` | `null` | 类型由 `valueType` 决定 |
| `valueType` | `'date' \| 'string'` | `'date'` | 来自 `dateProps` |
| `valueFormat` | `String` | `'yyyy-MM-dd HH:mm:ss'` | 字符串值的格式 |
| `format` | `String` | `null` | 输入框显示格式；缺省为 `yyyy-MM-dd` + 时间轮对应的时间格式 |
| `minuteStep` / `secondStep` | `Number` | `5` | 来自 `timeStepProp` |
| `weekStartsOn` / `min` / `max` | — | — | 来自 `dateProps`；`min` / `max` 可含时间 |
| `dropdownClass` | any | — | 同 `date-input` |

- `dropdown-icon="calendar"`；`dropdown-width` 不取 `anchor`，由内容撑开（面板宽度大于输入框）。
- 事件：`update:modelValue`、`change`（「确定」/「现在」提交时，值有变化才发）、`clear`，与其余输入组件一致。
- `clearable` 清空后草稿回到空值状态。

### 3. 草稿状态（`datetime-input.vue`）

```js
const draftDate = shallowRef(null)                               // 零点 Date 或 null
const draftTime = shallowRef({ hour: 0, minute: 0, second: 0 })
const core = useDateCore(draftDate, reactive({ valueType: 'date', min: toRef(props, 'min'), max: toRef(props, 'max') }))
```

- 日期部分完全交给 `useDateCore`：显示游标、`monthProxy` / `modelProxy`、翻月禁用态、「今日」禁用态与 `date-input` 同源。
- **写入路径**：`draftDate` 一律由 `useDateCore` 写入（零点），不直接改 `model`。
- **读取 / 提交路径**：
  - 打开面板（`@dropdown:show`）、外部 `model` 变化、提交后 → `reset()`：`draftDate` 取 model 的日期部分（空则为 null，越界不修正，沿用 `date-input`）；`draftTime = snapTime(model 的时间, columns)`。
  - `combine(date, time)` → `new Date(y, m, d, h, mi, s)`；`valueType === 'string'` 时经 `toDateString` 按 `valueFormat` 输出。
- **钳位**：`watch([draftDate, draftTime])` → `clampTime(draftTime, dayTimeBounds, columns)`，结果与原值不同才回写（回写后再次触发时已在界内，自然收敛）。
- **`dayTimeBounds`**：草稿日期等于 `min` 当天时下界为 `min` 的时刻；等于 `max` 当天时上界为 `max` 的时刻，`max` 时刻为 00:00:00 则上界为 `null`（含全天）。其余日期两侧均为 `null`。
- **提交守卫**：`confirmDisabled = !draftValue || isOutOfRange(draftValue)`，模板与 `confirm()` 共用。
- 输入框回显：`@blur` / `@enter` 调 `wrapper.syncInput()`，同 `date-input`。手输文本按 `toDate` 解析，`new Date('yyyy-MM-dd HH:mm:ss')` 在目标浏览器（Chrome / Edge 120、Firefox 128、Safari 20）均可解析。

### 4. 交互规则

| 触发 | 行为 |
|------|------|
| 点日期格 | 设草稿日期；显示游标跟随；时间保留；面板不收起 |
| 滚动 / 点击时间项 | 停止滚动 100ms 后取选中带项为该列值；只改草稿 |
| 点「确定」 | 写 model、发 `change`、收起 |
| 点「现在」 | `now` 各列取最近步进值 → 写 model、发 `change`、收起；越界时按钮禁用 |
| 点「今日」 | 草稿日期 = 今天（经 `useDateCore.updateModelValue`，保留时间），不收起 |
| 点标题 | 切月份视图（`month-picker`），选月后回到日期视图，草稿日期不变 |
| 点外部 / ESC | 收起，草稿丢弃；再次展开时从 model 重新初始化 |
| 「↑ / ↓」 | 翻月，边界禁用，同 `date-input` |

- 月份视图只替换日期区，时间轮保持可见可用。
- 时间项被禁用时不响应点击（`pointer-events: none`）且不提供 snap 点，滚动停下时必然落在可选项上；`syncFromScroll` 仍校验 `[disabled]` 作为兜底。

### 5. `time-options.js`

时间对象统一为 `{ hour, minute, second }`；边界为 `{ min, max }`，缺省侧为 `null`；列按「时 → 分 → 秒」排序，`values` 为该列全部可选数值。

| 函数 | 职责 |
|------|------|
| `buildTimeColumns({ minuteStep, secondStep })` | 生成可见列（步进 0 的列剔除），`values` 为 `0..max/step-1` 乘以 step |
| `toTimeFormat(columns)` | `HH` / `HH:mm` / `HH:mm:ss` |
| `snapTime(time, columns)` | 各列取最近步进值；未展示的列补 0 |
| `isOptionDisabled(key, value, time, bounds, columns)` | 把 `time` 的 `key` 位换成 `value`，高位沿用当前值、低位取网格两端：`最高可能时刻 < min` 或 `最低可能时刻 > max` 则禁用 |
| `nearestTime(boundary, columns, direction)` | 从边界出发沿方向在步进网格上找最近时间；低位无解时向高位进 / 借位；最高位也溢出返回 `null` |
| `clampTime(time, bounds, columns)` | 界内原样返回（同一引用），否则取 `nearestTime` |

- `nearestTime` 以「完整时刻」与边界比较：未展示的列为 0，已展示的低位先取极端值（向后取最大、向前取最小）。只比较单列会在隐藏列时出错，例如仅小时精度、边界 08:30 会错误地取到 08。
- 算法已在原型阶段与暴力遍历对拍：5 种列组合 × 12 组边界 × 2 方向共 120 组一致。

示例（min 09:30:00，步进 5/5）：

| 当前草稿 | 操作 | 结果 |
|----------|------|------|
| 10:00:00 | 点 09 时 | 09:30:00，分列自动滚到 30，分 00~25 置灰 |
| 09:35:00 | 分列向上滚到 25 | 弹回 30，取值不变 |
| 08:15:00（次日） | 点 min 当天 | 09:30:00 |

### 6. `time-picker.vue` 扩展

- 新增 props：`rows`（可视行数，默认 5）、`min` / `max`（`{ hour, minute, second } | null`，默认 `null`）。
- 列由 `buildTimeColumns` 生成，`v-for` 只渲染可见列，表头与冒号分隔符随列数变化。
- 占位数 = `(rows - 1) / 2`，`syncFromScroll` 使用同一值钳位下标；`rows` 须为奇数。
- 选中带 `top: calc((100% - var(--cell-height)) / 2)`；表头高度、列行高由 CSS 变量控制，`datetime-input` 传入 40px / 28px，`time-input` 保持 32px / 32px。
- 禁用项：沿用 `pointer-events: none` + `scroll-snap-align: none`，增加 `color: var(--mu-text-color-muted)`，与 `.mu-date-cell[disabled]` 一致。
- 去掉 `internalChange` 标志：model 变化后逐列比较「选中带项的值」与 model，不一致才 `scrollToCenter`。自身滚动回写不会二次定位，而面板钳位改动的其他列会跟随滚动。原标志在 nextTick 才复位，面板在同一 flush 内的钳位回写会被误判为自身回写而不滚动。
- `scrollToCenter` 增加 `behavior` 参数，挂载时用 `instant`，其后用 `smooth`。
- `time-input` 行为保持不变（默认 `rows: 5`，无边界），仅步进为 0 时不再显示只剩 `00` 的列。

### 7. 样式

- `.mu-datetime-dropdown`：`display: grid`、`gap` / `padding` 为 `--mu-half-spacing`、`width: max-content`；通过 CSS 变量传入列数。
- 预览文案：`--mu-text-color-normal`，空值时加 `[muted]` 属性显示 `--mu-text-color-muted`。
- `time-picker` 内对 `.mu-time-picker__*` 的覆盖保持在同一文件并置于原规则之后，避免同特异性覆盖随 import 顺序漂移。
- 知识库条目「Teleport 弹层与宿主组件的 CSS 变量级联断裂」：`time-picker` 的 `--cell-height` 须由 `datetime-input` 在下拉面板内部的元素上声明，不能挂在 `.mu-datetime-input` 根上。

---

## 边界情况清单

| 场景 | 预期行为 |
|------|----------|
| 空值展开 | 显示钳位到 `[min, max]` 的当月（同 `date-input`）；时间轮 00:00:00；预览为占位提示；「确定」禁用 |
| 已有值展开 | 日期高亮、时间轮定位到该值；游标在该值所在月 |
| model 的时间不在步进网格上（外部写入） | 各列取最近步进值作为草稿；未操作直接「确定」会写回取整后的值 |
| 隐藏列 | 列不渲染；提交值该位为 0；预览与输入框格式不含该位 |
| 仅传 `min` 或仅传 `max` | 单侧生效 |
| `min` / `max` 为日期字符串（无时间） | `min` 即当天 00:00:00；`max` 视为含当天全天 |
| `min` / `max` 为含时间的字符串 | 经 `toDate` 解析为 `Date` 后取时刻 |
| 边界日 | 日期格按日判定可点；时间轮低位贴边置灰；草稿越界自动钳位 |
| 边界日当天网格上无可选值（如 `min` 23:57、分步进 15） | 该日可点，草稿时间保持原值，「确定」禁用；切到其他日期后恢复 |
| `min > max` | 日期格全部禁用，「今日」「现在」禁用，无法提交（不自动交换，同 `date-input`） |
| 外部传入越界值 | 不修正、不清空；「确定」禁用，直到草稿进入界内 |
| 展开期间外部改 model | 草稿同步为新值（`watch(model)` → `reset()`） |
| 「现在」取整后越界 | 按钮禁用；点击处理中再校验一次 |
| 月视图 | 时间轮可用；选月不改草稿日期 |
| 输入框位于视口右侧 | `dropdown-panel` 自动改为右对齐 |
| 输入框位于视口下半部且上方也不足 278px | 放在下方并被裁剪（现有 `dropdown-panel` 行为，非本任务引入） |
| 暗色模式 | 全部使用 `--mu-*` 变量，无额外适配 |

---

## 验证计划

1. **代码规范**：`npx eslint`、`npx stylelint` 对改动文件退出码 0，`complexity` 不超 10。
2. **算法**：`time-options.js` 以 Node 直接对拍暴力遍历（列组合 5 种 × 边界 12 组 × 方向 2）。
3. **demo 页**（`/form/datetime-input/`，重启 `demo:build` 后访问，URL 加 cache-bust 参数）：
   - 基础用法：空值 → 点日期（值不变）→ 调时间 → 「确定」（值更新）→ 展开期间点外部收起后再展开，草稿已丢弃。
   - 快捷入口：「今日」保留时间；「现在」提交当前时间（步进取整）。
   - 精度：`HH:mm:ss` / `HH:mm` / `HH` 三种列数与格式。
   - 可选范围：min 当天点 09 时 → 09:30；分列滚到 25 弹回；max 当天点 18 时 → 18:00，分 05 之后与秒 05 之后置灰；范围外日期置灰不可点。
   - 月视图切换、`clearable`、禁用、手输文本回车 / 失焦回显。
   - 暗色模式。
4. **time-input 回归**：默认行为不变；`second-step` 为 0 时秒列隐藏。

---

## 实施后提醒（非设计范围）

- 经用户确认后同步文档：`skills/mussel-ui/references/components/form.md`、`docs/quick-reference_components.md`、`docs-site/components/`（新增 `datetime-input.md`）。
- 若采纳「步进为 0 隐藏列」，核对 `time-input` 文档中相关描述。
- 新增 demo 页后更新 `demo/README.md` 的页面数与地址清单。
- 若后续在视口下半部裁剪问题上有需求，另立方案处理 `dropdown-panel` 的溢出行为，不并入本任务。
