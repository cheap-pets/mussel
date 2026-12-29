# 设计：calendar、date-input 与 date-range-input 的 min / max 范围限制

## 设计边界
- 目标 / 成功标准：
  - `MuCalendar`、`MuDateInput`（含全部 5 种 `type`：`date` / `week` / `month` / `quarter` / `year`）与 `MuDateRangeInput` 完整支持 `dateProps` 中已声明的 `min` / `max` 属性。
  - 超出 `[min, max]` 的单元格置灰且不可悬停、不可点击；「今日/本周/本月/本季/本年」及翻页按钮（月/十年）在目标越界时禁用；写入路径拒绝越界新值，但允许清空且不篡改外部已传入的值。
- 硬约束（仅限用户或需求明确陈述）：
  - 范围覆盖 `calendar`、`date-input`、`date-range-input` 及其共用子面板，输出方案文件（本阶段不改源码、不改 docs）。
  - 遵循仓库约定：纯 JS、Composition API `<script setup>`、颜色/间距一律 `--mu-*` 变量、禁用态沿用 `[disabled]` 属性。
- 非目标：
  - 不改动 `src/utils/date.js#toDate` 的既有字符串解析行为。
  - 不改动 `use-date-grid.js`、`use-decade-picker.js` 的既有职责。
  - 不更新 `docs-site/`、`docs/`、`skills/`（遵循 `AGENTS.md`：代码完成且经用户确认后再更新文档）。
- 收敛级别：standard

## 决策记录
- [已决] 采用闭区间 + 粒度交集语义 — `date` 按日、`month` 按月、`quarter` 按季、`year` 按年闭区间比较；`week` 以行内 7 日 `[weekStart, weekEnd]` 与 `[min, max]` 有交集即视为可选，避免含 `min`/`max` 的首尾周被误禁。
- [已决] 翻页按钮采用单侧比较 — `prev` 仅与 `min` 比较，`next` 仅与 `max` 比较。游标已位于区间外（如 `displayMonth > max`）时仍允许向有效区间翻回，不锁死导航。
- [已决] 未选中时默认浏览游标钳位至 `[min, max]` — 仅当无选中值（`date-range-input` 为 `startDate` 与 `endDate` 皆空）且非倒置（`min <= max`）时把 `todayObj` 钳位到 `[min, max]`，解决打开面板即全灰的问题。
- [已决] 不自动清空/修正父组件传入的已有 `model` 值 — 仅拦截用户新选与越界写入；清空（`null`/空串）始终放行。`date-range-input` 中仅拦截「变更后仍越界」的一侧，避免外部已传入越界端点时误拦用户点击区间内另一侧。
- [已决] `quarter` 粒度使用 `toQuarterObject` 解析边界 — 复用现有工具函数，同时支持 `Date`、日期字符串与 `'yyyy-Qq'` 格式。
- [已决] 禁用态样式使用 `--mu-text-color-muted` + `pointer-events: none`（不改背景色）— 用户明确要求超出范围的日期保持背景不变、文字置灰、无鼠标交互；`selected` + `disabled` 自动保留选中背景（`--mu-primary-translucent`）。
- [已决] `selected + disabled` 保留选中背景、文字置灰、不可点 — 三个 picker（`date-picker`、`week-picker`、`date-range-picker`）统一表现，动态收紧或外部传入越界值时仍可识别当前选中项。
- [已决] 手输越界值被拒后在 `blur` / `enter` 时回写输入框回显 — 由 `combo-wrapper.vue` 暴露 `syncInput()`（将原生 `<input>.value` 同步为 `model.value ?? ''`），`date-input.vue` / `date-range-input.vue` 在 `@blur` 与 `@enter` 调用；**不在** `comboValue` setter 内逐键重置，因 `v-model` 每次 `input` 都会触发，逐键重置会打断 `'2' → '2026-10-15'` 的正常键入。
- [已决] 将 `MuDateRangeInput` / `date-range-picker.vue` 纳入本次实现 — 与 `calendar`、`date-input` 共用 `dateProps` 与 `date-bounds.js`；抽出 `isPrevMonthDisabled` / `isNextMonthDisabled` 避免在 `date-core.js` 与 `date-range-input.vue` 重复。
- [暂缓] 负时区下 `'yyyy-MM-dd'` / `'yyyy-MM'` / `'yyyy'` 经 `new Date()` 按 UTC 解析偏移一天 — 与 `src/utils/date.js#toDate` 既有行为一致；全局修正超出本任务范围，后续若有负时区需求再统一修复。
- [暂缓] `month-picker` / `quarter-picker` / `year-picker` 在无选中值时的十年页默认定位 — 改动 `useDecadePicker` 会增加非必要复杂度；单侧翻页按钮已保证用户可导航回有效十年。
- [暂缓] `date-range-picker` 的 `[in-range][disabled]` 不置灰 — 仅外部传入或动态收紧可构造；后果仅为区间内越界格视觉不一致，修复成本高于收益。
- [已拒绝] 在 `use-date-grid.js` 中内置 `min`/`max` — 违背其现有职责（仅负责网格构建，不涉选中/过滤策略）。
- [已拒绝] 对 `min > max`（倒置范围）自动交换 — 静默掩盖调用方传参错误；按条件自然判定为全部禁用、且不钳位浏览游标。

---

## 现状分析

- `src/components/calendar/constants.js` 的 `dateProps` 已声明 `min: [Date, String]`、`max: [Date, String]`。
- `calendar.vue`、`date-input.vue` 与 `date-range-input.vue` 均展开 `...dateProps`，但未传给子面板，也未在 `date-core.js`、工具栏按钮或样式中消费。
- 涉及的子面板共 6 个，均未声明 `min` / `max` props：
  - `date-picker.vue`（`calendar` 日期视图、`date-input` `type="date"`）
  - `week-picker.vue`（`date-input` `type="week"`）
  - `month-picker.vue`（`calendar` 月份跳转面板、`date-input` `type="month"` 及日期/周视图的月份跳转面板）
  - `quarter-picker.vue`（`date-input` `type="quarter"`）
  - `year-picker.vue`（`date-input` `type="year"`）
  - `date-range-picker.vue`（`date-range-input`）
- `demo/src/data/calendar/main-view.vue` 与 `demo/src/form/date-input/main-view.vue` 已存在「可选范围」演示节（`min = new Date(2026, 9, 1)`，`max = new Date(2026, 9, 31)`）；`demo/src/form/date-range-input/main-view.vue` 尚未有该节。
- `date-range-picker.vue` 内已有局部 `dayKey` 写法（`year * 10000 + month * 100 + date`，month 为 0 基），本方案将其抽入 `date-bounds.js` 并由 `date-range-picker.vue` 改为复用。

---

## 方案总览

1. **新增纯函数工具 `src/components/calendar/date-bounds.js`**：集中实现边界归一化、键编码、各粒度越界判定、`getWeekBounds`、单侧翻月判定与游标钳位 `clampDate`，避免各组件重复手写比较逻辑。
2. **扩展 `src/components/calendar/date-core.js`**：接入 `bounds`、`prevMonthDisabled`、`nextMonthDisabled`、未选中游标钳位、`goPrevMonth` / `goNextMonth` 守卫，以及 `updateModelValue` 按 `props.type` 执行越界拦截。
3. **补全 6 个 picker 子面板**：声明 `min` / `max` props，标记单元格/周行/年份/翻页按钮禁用态，并在点击处理器中早退（既阻止写值，也阻止 emit `*-cell-click` 关闭下拉）；`date-range-picker.vue` 同步守卫 `selectDate`。
4. **接线 `calendar.vue`、`date-input.vue`、`date-range-input.vue` 与 `combo-wrapper.vue`**：向子面板透传 `:min="min" :max="max"`，为工具栏「今日/本周/本月/本季/本年」及上下翻页按钮绑定 `:disabled` 并做点击守卫；`date-range-input.vue` 同步钳位空值游标并在 `setRange` 拦截越界新值；`combo-wrapper.vue` 暴露 `syncInput()` 供 `blur` / `enter` 时复位越界手输回显。
5. **补全禁用态样式**：`date-grid.scss` 增加 `.mu-date-cell[disabled]`（不改背景色，仅置灰文字并禁用指针事件）；`week-picker.vue` 补充 `[row-selected][disabled]` 覆盖规则。

---

## 改动清单

| 文件 | 变更 | 说明 |
|------|------|------|
| `src/components/calendar/date-bounds.js` | 新增 | 纯函数边界归一化、键编码、五粒度判定、`getWeekBounds`、单侧翻月判定、`clampDate` |
| `src/components/calendar/date-core.js` | 修改 | `bounds`、`prevMonthDisabled`、`nextMonthDisabled`、游标钳位、翻页/写入守卫 |
| `src/components/calendar/date-grid.scss` | 修改 | `.mu-date-cell` 块内末尾新增 `.mu-date-cell[disabled]` |
| `src/components/calendar/date-picker.vue` | 修改 | 声明 `min`/`max`，细胞附加 `disabled`，点击守卫 |
| `src/components/calendar/week-picker.vue` | 修改 | 声明 `min`/`max`，计算 `disabledRows`，禁用 `row-hover` 与点击，补充 `[row-selected][disabled]` 样式 |
| `src/components/calendar/month-picker.vue` | 修改 | 声明 `min`/`max`，十年翻页/年份/月份禁用态与点击守卫 |
| `src/components/calendar/quarter-picker.vue` | 修改 | 声明 `min`/`max`（用 `normalizeQuarterBounds`），十年翻页/年份/季度禁用态与点击守卫 |
| `src/components/calendar/year-picker.vue` | 修改 | 声明 `min`/`max`，十年翻页/年份禁用态与点击守卫（保留既有 `year >= 0` 下限） |
| `src/components/calendar/date-range-picker.vue` | 修改 | 声明 `min`/`max`，复用 `date-bounds.js`，细胞附加 `disabled`，守卫 `selectDate` 与点击 |
| `src/components/calendar/calendar.vue` | 修改 | 透传 `min`/`max` 给 `month-picker`/`date-picker`；绑定「今日」与翻页按钮 `:disabled` |
| `src/components/form/combo-wrapper.vue` | 修改 | 给 `<input>` 绑 `ref="inputRef"` 并暴露 `syncInput()`，供日期类组件复位越界手输回显 |
| `src/components/form/date-input.vue` | 修改 | 透传 `min`/`max` 给 5 个 picker；计算 `presentDisabled` 并绑定「今 X」与翻页按钮 `:disabled`；`@blur`/`@enter` 调用 `wrapper?.syncInput()` |
| `src/components/form/date-range-input.vue` | 修改 | 补 `ref="wrapper"`；透传 `min`/`max` 给 `date-range-picker`；绑定「今日」与翻页按钮 `:disabled`、空值游标钳位、`setRange` 越界新值拦截；`@blur`/`@enter` 调用 `wrapper?.syncInput()` |

无 `src/utils/date.js`、`use-date-grid.js`、`use-decade-picker.js`、`use-quarter-picker.js`、`constants.js` 改动。

---

## 详细设计

### 1. `src/components/calendar/date-bounds.js`（新增）

所有比较均基于本地年月日整数键，避免 `Date` 实例带时分秒导致当天被误判越界。

```js
import { toDateObject, toQuarterObject, getPrevMonth, getNextMonth } from '@/utils/date'

export function dayKey (obj) {
  return obj.year * 10000 + obj.month * 100 + obj.date
}

export function monthKey (obj) {
  return obj.year * 100 + obj.month
}

export function quarterKey (obj) {
  return obj.year * 4 + obj.quarter
}

export function normalizeBounds (min, max) {
  return {
    min: toDateObject(min),
    max: toDateObject(max)
  }
}

export function normalizeQuarterBounds (min, max) {
  return {
    min: toQuarterObject(min),
    max: toQuarterObject(max)
  }
}

export function getWeekBounds (obj, weekStartsOn = 0) {
  const d = new Date(obj.year, obj.month, obj.date)
  const offset = (d.getDay() - weekStartsOn + 7) % 7
  const start = new Date(obj.year, obj.month, obj.date - offset)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)

  return { start: toDateObject(start), end: toDateObject(end) }
}

export function isDateOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = dayKey(obj)

  return (bounds.min != null && k < dayKey(bounds.min)) ||
    (bounds.max != null && k > dayKey(bounds.max))
}

export function isWeekOutOfRange (weekStart, weekEnd, bounds) {
  if (!weekStart || !weekEnd || !bounds) return false

  return (bounds.min != null && dayKey(weekEnd) < dayKey(bounds.min)) ||
    (bounds.max != null && dayKey(weekStart) > dayKey(bounds.max))
}

export function isMonthOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = monthKey(obj)

  return (bounds.min != null && k < monthKey(bounds.min)) ||
    (bounds.max != null && k > monthKey(bounds.max))
}

export function isQuarterOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = quarterKey(obj)

  return (bounds.min != null && k < quarterKey(bounds.min)) ||
    (bounds.max != null && k > quarterKey(bounds.max))
}

export function isYearOutOfRange (year, bounds) {
  if (year == null || !bounds) return false

  return (bounds.min != null && year < bounds.min.year) ||
    (bounds.max != null && year > bounds.max.year)
}

export function isValueOutOfRange (value, type, props) {
  if (!value) return false

  if (type === 'quarter') {
    return isQuarterOutOfRange(
      toQuarterObject(value),
      normalizeQuarterBounds(props.min, props.max)
    )
  }

  const bounds = normalizeBounds(props.min, props.max)

  switch (type) {
    case 'week': {
      const { start, end } = getWeekBounds(value, props.weekStartsOn ?? 0)

      return isWeekOutOfRange(start, end, bounds)
    }
    case 'month':
      return isMonthOutOfRange(value, bounds)
    case 'year':
      return isYearOutOfRange(value.year, bounds)
    default:
      return isDateOutOfRange(value, bounds)
  }
}

export function isPrevMonthDisabled (year, month, bounds) {
  return bounds?.min != null && monthKey(getPrevMonth(year, month)) < monthKey(bounds.min)
}

export function isNextMonthDisabled (year, month, bounds) {
  return bounds?.max != null && monthKey(getNextMonth(year, month)) > monthKey(bounds.max)
}

export function clampDate (obj, bounds) {
  const { min, max } = bounds

  if (min && max && dayKey(min) > dayKey(max)) return obj
  if (min && dayKey(obj) < dayKey(min)) return min
  if (max && dayKey(obj) > dayKey(max)) return max

  return obj
}
```

### 2. `src/components/calendar/date-core.js`

- 计算属性：
  - `bounds = computed(() => normalizeBounds(props.min, props.max))`
  - `prevMonthDisabled = computed(() => isPrevMonthDisabled(displayYear.value, displayMonth.value, bounds.value))`
  - `nextMonthDisabled = computed(() => isNextMonthDisabled(displayYear.value, displayMonth.value, bounds.value))`
- 导航守卫：
  - `goPrevMonth()` 开头加 `if (prevMonthDisabled.value) return`
  - `goNextMonth()` 开头加 `if (nextMonthDisabled.value) return`
- 写入守卫（`updateModelValue`）：
  - 先 `value = toDateObject(value)`；
  - 若 `value && isValueOutOfRange(value, props.type || 'date', props)` 直接 `return`（不写入越界值）；
  - `!value`（清空）始终放行。
  - 注意：`week` 粒度按整周交集判定，与 `week-picker.vue` 点击提交该周首日（可能 `< min`）一致，不会误拦含 `min` 的周。
- 浏览游标初始化与联动：
  - `watchEffect(() => setDisplayMonth(selected.value || clampDate(todayObj, bounds.value)))`
  - 当 `model` 为 `null` 且 `today` 位于 `[min, max]` 外（且 `min <= max`）时，初始月份自动定位到 `min` 或 `max` 所在月。
- 返回对象新增导出：`bounds`、`prevMonthDisabled`、`nextMonthDisabled`。

### 3. 子面板改动

所有 picker 均新增 `min: [Date, String], max: [Date, String]` props。

#### 3.1 `date-picker.vue`
- `const bounds = computed(() => normalizeBounds(props.min, props.max))`
- 在既有 `cells` computed 中为每个单元格附加 `disabled: isDateOutOfRange(cell, bounds.value)`（`prev`/`next` 跨月单元格同样按其真实年月日判定）。
- 模板绑定 `:disabled="cell.disabled || null"`。
- `onCellClick(cell)` 开头加 `if (cell.disabled) return`（阻止写值与 `emit('dateCellClick', cell)`）。

#### 3.2 `week-picker.vue`
- `const bounds = computed(() => normalizeBounds(props.min, props.max))`
- 计算 `disabledRows`（`Set<number>`）：按 7 个一组遍历 `data.value`，用 `isWeekOutOfRange(cells[i], cells[i + 6], bounds.value)` 判断整行是否禁用。
- 模板绑定：
  - `:disabled="disabledRows.has(cell.rowIndex) || null"`
  - `:row-hover="(!disabledRows.has(cell.rowIndex) && cell.rowIndex === hoveredRow) || null"`
- `onCellClick(cell)` 开头加 `if (disabledRows.value.has(cell.rowIndex)) return`（阻止写值与 `emit('dateCellClick', cell)`）。
- 样式末尾（置尾以压过 `.mu-week-picker__body .mu-date-cell[row-selected]` 的 `(0,3,0)` 特异性）：
  ```scss
  .mu-week-picker__body .mu-date-cell[row-selected][disabled] {
    color: var(--mu-text-color-muted);
  }
  ```
  （注：`pointer-events: none` 下禁用格不触发 `mouseenter`，无需额外的 `onCellEnter` 置空分支。）

#### 3.3 `month-picker.vue`
- `const bounds = computed(() => normalizeBounds(props.min, props.max))`
- 单侧十年翻页禁用：
  - `prevDecadeDisabled = computed(() => bounds.value.min != null && startYear.value <= bounds.value.min.year)`
  - `nextDecadeDisabled = computed(() => bounds.value.max != null && startYear.value + 10 > bounds.value.max.year)`
  - 十年箭头格绑定 `:disabled="prevDecadeDisabled || null"` / `:disabled="nextDecadeDisabled || null"`，翻页点击经局部 `goPrevDecade` / `goNextDecade` 守卫；**不**在 `setStartYear` 内拦截（避免阻断 `useDecadePicker` 的 `watchEffect` 同步）。
- 年份格：`:disabled="isYearOutOfRange(y, bounds) || null"`，点击守卫后调用 `onYearCellClick(y)`。
- 月份格：`:disabled="(isActiveDecade && isMonthOutOfRange({ year: chosenYear, month: m }, bounds)) || null"`，`onMonthCellClick(month)` 中 `!isActiveDecade` 之后增加 `if (isMonthOutOfRange({ year, month }, bounds.value)) return`。

#### 3.4 `quarter-picker.vue`
- `const bounds = computed(() => normalizeQuarterBounds(props.min, props.max))`
- 十年箭头格绑定 `:disabled="prevDecadeDisabled || null"` / `:disabled="nextDecadeDisabled || null"`，十年翻页与年份格规则与 `month-picker.vue` 完全一致。
- 季度格：`:disabled="(isActiveDecade && isQuarterOutOfRange({ year: chosenYear, quarter: q }, bounds)) || null"`，`onQuarterCellClick(quarter)` 增加 `if (isQuarterOutOfRange({ year, quarter }, bounds.value)) return`。

#### 3.5 `year-picker.vue`
- `const bounds = computed(() => normalizeBounds(props.min, props.max))`
- `prevDecadeDisabled = computed(() => startYear.value - 10 < 0 || (bounds.value.min != null && startYear.value <= bounds.value.min.year))`
- `nextDecadeDisabled = computed(() => bounds.value.max != null && startYear.value + 10 > bounds.value.max.year)`
- 十年箭头格绑定 `:disabled="prevDecadeDisabled || null"` / `:disabled="nextDecadeDisabled || null"`，翻页点击守卫同 `month-picker.vue`（保留 `setStartYear` 内的既有 `year >= 0` 检查）。
- 年份格：`:disabled="isYearOutOfRange(y, bounds) || null"`，`onYearCellClick(year)` 开头增加 `if (isYearOutOfRange(year, bounds.value)) return`。

#### 3.6 `date-range-picker.vue`
- 移除局部 `dayKey`，改为从 `./date-bounds` 导入 `dayKey`、`normalizeBounds`、`isDateOutOfRange`。
- `const bounds = computed(() => normalizeBounds(props.min, props.max))`
- 在既有 `cells` computed 中为每个单元格附加 `disabled: isDateOutOfRange(cell, bounds.value)`（`prev`/`next` 跨月单元格同样按其真实年月日判定）。
- 模板绑定 `:disabled="cell.disabled || null"`（`pointer-events: none` 下禁用格不触发 `mouseenter`，无需额外的 `onCellEnter` 置空分支）。
- `selectDate(date)` 开头加 `if (!date || isDateOutOfRange(toDateObject(date), bounds.value)) return`（同时覆盖单元格点击与外部 `goToday` 调用）。
- `onCellClick(cell)` 开头加 `if (cell.disabled) return`。

### 4. `calendar.vue`、`date-input.vue` 与 `date-range-input.vue` 接线

#### 4.1 `calendar.vue`
- 从 `useDateCore` 解构 `bounds`、`prevMonthDisabled`、`nextMonthDisabled`。
- `const todayDisabled = computed(() => isDateOutOfRange(todayObj, bounds.value))`
- 工具栏按钮（Vue 组件直接传 boolean `:disabled`）：
  - 今日：`:disabled="todayDisabled"`，`onTodayClick()` 开头 `if (todayDisabled.value) return`。
  - 上一月：`:disabled="prevMonthDisabled"`。
  - 下一月：`:disabled="nextMonthDisabled"`。
- 子面板透传：`<month-picker ... :min="min" :max="max" />`、`<date-picker ... :min="min" :max="max" />`。

#### 4.2 `date-input.vue`
- 从 `core` 解构 `prevMonthDisabled`、`nextMonthDisabled`。
- 按当前 `view.value` 计算「今 X」按钮禁用态：
  ```js
  const presentDisabled = computed(() => isValueOutOfRange(todayObj, view.value, props))
  ```
  - `view === 'date'`：今日是否在 `[min, max]` 外；
  - `view === 'week'`：本周 `[weekStart, weekEnd]`（按 `weekStartsOn`）是否与 `[min, max]` 无交集；
  - `view === 'month'`：本月是否在 `[min, max]` 外（含 `type="date"`/`"week"` 切到月份跳转视图时）；
  - `view === 'quarter'`：本季是否在 `[min, max]` 外（支持 `'yyyy-Qq'` 边界）；
  - `view === 'year'`：今年是否在 `[min, max]` 外。
- 工具栏按钮：
  - `presentCaption` 按钮：`:disabled="presentDisabled"`，`goPresent()` 开头 `if (presentDisabled.value) return`。
  - 上一月 / 下一月：`:disabled="prevMonthDisabled"` / `:disabled="nextMonthDisabled"`。
- 5 个子面板（`year-picker`、`month-picker`、`quarter-picker`、`date-picker`、`week-picker`）均透传 `:min="min" :max="max"`。
- 回显复位：在 `<combo-wrapper>` 上绑定 `@blur="syncInput"`、`@enter="syncInput"`（`syncInput = () => wrapper.value?.syncInput()`），确保手输越界值失焦或回车后显示值与 `model` 一致，同时不打断逐键输入。

#### 4.3 `date-range-input.vue`
- `<combo-wrapper>` 补 `ref="wrapper"`，并绑定 `@blur="syncInput"`、`@enter="syncInput"`（同 §4.2）。
- 计算属性（复用 `./date-bounds`）：
  - `bounds = computed(() => normalizeBounds(props.min, props.max))`
  - `todayDisabled = computed(() => isDateOutOfRange(todayObj, bounds.value))`
  - `prevMonthDisabled = computed(() => isPrevMonthDisabled(displayYear.value, displayMonth.value, bounds.value))`
  - `nextMonthDisabled = computed(() => isNextMonthDisabled(displayYear.value, displayMonth.value, bounds.value))`
- `anchorDate()` 缺省回退改为 `clampDate(todayObj, bounds.value)`，并直接用 `anchorDate()` 初始化 `displayYear` / `displayMonth`（无选中且区间非倒置时，初始即落在 `[min, max]` 所在月）。
- 工具栏按钮：
  - 「今日」：`:disabled="todayDisabled"`，`goToday()` 开头加 `if (todayDisabled.value) return`；
  - 上一月 / 下一月：`:disabled="prevMonthDisabled"` / `:disabled="nextMonthDisabled"`，`goPrevMonth()` / `goNextMonth()` 分别做禁用守卫。
- 子面板透传：`<date-range-picker ... :min="min" :max="max" />`。
- `setRange(startDate, endDate)` 写入守卫：
  - 若两侧皆空（清空），直接置 `model.value = null`；
  - 仅校验**发生变更且非空**的一侧是否越界（与既有 `toDateObject(model.value?.startDate)` / `endDate` 用 `dayKey` 比较），避免外部已传入越界端点时误拦用户点击区间内另一侧；任一新增/变更侧越界则直接 `return`。

#### 4.4 `src/components/form/combo-wrapper.vue`
- `<input>` 补 `ref="inputRef"`（`shallowRef`），新增并 `defineExpose`：
  ```js
  function syncInput () {
    if (inputRef.value) inputRef.value.value = model.value ?? ''
  }
  ```
- 仅暴露方法，不在 `combo-wrapper.vue` 内自动挂载 `blur`/`enter` 调用，避免影响 `select` / `multi-select` 等其他复用方。

### 5. `src/components/calendar/date-grid.scss`

在 `.mu-date-cell` 块末尾（`&[muted]`、`&:hover`、`&[selected]`、`&[present]` 之后）追加：

```scss
  &[disabled] {
    pointer-events: none;
    color: var(--mu-text-color-muted);
  }
```

- 与同文件内既有状态规则置尾，避免同特异性覆盖顺序漂移。
- 因不覆盖背景色，`selected + disabled` 自动保留 `[selected]` 的主色半透明底，文字置灰、不可点；`week-picker.vue` 的 `[row-selected][disabled]` 只覆盖 `color`，三者一致。

---

## 边界情况清单

| 场景 | 预期行为 |
|------|----------|
| 仅传 `min` 或仅传 `max` | 单侧限制生效，另一侧不限 |
| 均未传 / 传 `null` / 非法日期字符串 | `normalizeBounds` 对应侧为 `null`，退化为现状无限制 |
| `Date` 带时分秒（如 `new Date(2026, 9, 1, 18, 0)`） | 按本地年月日整数键闭区间比较，`2026-10-01` 当天可选 |
| 跨月补齐格（`prev`/`next`） | 按真实年月日判定；在区间内仍可点击选中 |
| `today` 位于 `[min, max]` 外且 `model` 为 `null` | 初始显示月份钳位至 `min` 或 `max` 所在月；「今日」按钮禁用 |
| 已有 `model` 位于 `[min, max]` 外（外部传入或动态收紧 `min`/`max`） | 不自动清空/修改 `model`；游标保留在 `model` 所在月，向区间方向的翻页按钮保持可用 |
| `min > max`（倒置区间） | 全部单元禁用、不钳位游标、翻页与快捷按钮不可越界 |
| `type="week"` 首尾跨界周 | 按整周 7 日与 `[min, max]` 交集判定；点击该周提交首日仍通过 `updateModelValue` |
| `type="quarter"` 使用 `'2026-Q2'` / `'2026-Q4'` 字符串 | 经 `toQuarterObject` 正确解析并限制季度、年份及十年翻页 |
| `clearable` 清空 | `value` 为 `null`（区间组件两侧皆空）始终放行，不受 `min`/`max` 阻拦 |
| `date-input` / `date-range-input` 手输越界日期后回车或失焦 | 写入守卫拒绝新增/变更的越界值，`model` 保持原值；`blur` / `enter` 时经 `syncInput()` 将 `<input>.value` 复位为当前 `model` 格式化值（正常逐键输入中间态不被打断） |
| `date-range-input` 外部已传越界 `startDate` 后点击区间内日期作为 `endDate` | `startDate` 未变不拦截，`endDate` 在区间内放行，可正常完成区间选择 |
| `date-range-input` 点击「今日」 | 今日越界时按钮禁用且 `selectDate` 同步拦截 |

---

## 验证计划

1. **代码规范**：
   - `npx eslint --ext .js,.vue src demo/src` 退出码 0
   - `npx stylelint "src/**/*.scss" "demo/src/**/*.scss"` 退出码 0
2. **既有 demo 页直接验证**（`http://localhost:3000`，注意 Edit 后 touch 文件 + URL 加 cache-bust 参数）：
   - `demo/src/data/calendar/main-view.vue`（「可选范围」节：`limited = 2026-10-15`，`min = 2026-10-01`，`max = 2026-10-31`）：
     - 10 月 1~31 可选，补齐的 9 月末/11 月初单元格置灰不可点；
     - 「今日」按钮禁用（当前日期为 2026-12-20）；
     - 上/下翻月按钮禁用；
     - 点击标题打开月份面板：仅 2026 年 10 月可选，其余年份/月份与左右十年箭头均禁用。
   - `demo/src/form/date-input/main-view.vue`（「可选范围」节：`limited = null`，`min = 2026-10-01`，`max = 2026-10-31`）：
     - 展开下拉自动落在 2026-10（未选中钳位生效），而非全灰的 2026-12；
     - 选 10-01、10-31 正常提交并关闭；点越界格无反应且下拉不关闭；
     - 「今日」及翻月按钮禁用。
3. **补充验证用例**（实施阶段可在 demo 中临时或正式补充）：
   - `type="week"`（含跨界首尾周可选、纯越界周禁用且无 `row-hover`、`week-starts-on` 为 `0` / `1`）；
   - `type="month"`、`type="quarter"`（含 `'2026-Q2'`~`'2026-Q4'`）、`type="year"`；
   - `MuDateRangeInput`（`demo/src/form/date-range-input/main-view.vue` 补充「可选范围」节：空值钳位至 `min`/`max` 月、越界格不可点、「今日」与翻月按钮禁用、外部越界 `startDate` 时选中格保留主色背景且点区间内日期不误拦、`editable` 模式下手输越界区间回车/失焦后 `<input>.value` 复位且 `model` 不变、`clearable` 正常清空）；
   - `MuDateInput` 开启 `editable` 后逐键输入 `'2026-10-15'`（验证中间态不被擦除），以及手输 `'2027-01-05'` 回车与失焦后断言 `<input>.value` 等于当前 `model` 格式化值；
   - 仅传 `min` / 仅传 `max`、字符串边界（`'2026-10-01'`）、`value-type="string"`、动态收紧 `min`/`max` 后已有越界 `model` 可正常翻回区间且不被清空；
   - `min > max` 倒置范围全禁用；
   - 浅色与暗色模式（`.mu-root.mu-dark`）下 `muted`、`disabled`、`selected+disabled` 视觉区分度。

---

## 实施后提醒（非本阶段范围）

`min` / `max` 生效后，经用户确认再同步以下仍写「已声明，当前版本未生效」的文档：

- `skills/mussel-ui/references/components/data.md:123-124`、`form.md:354-355`、`form.md:381-382`
- `docs/quick-reference_components.md:1148-1149`、`1179-1180`、`1678-1679`
- `docs-site/components/calendar.md:27`、`:51`；`date-input.md:75-77`、`:105`；`date-range-input.md:70`
