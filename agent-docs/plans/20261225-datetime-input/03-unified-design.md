# 整体修改方案：日期 / 时间选择面板视觉统一与 DatetimeInput

> 本文档整合了对 [02-design.md](./02-design.md) 的评审结论及后续范围调整，覆盖仓库内全部日期 / 时间选择面板，给出统一、紧凑、可直接落地的整体方案。

## 设计边界

- **目标 / 成功标准**：
  1. 统一所有日期 / 时间下拉面板（`MuDateInput`、`MuDateRangeInput`、`MuTimeInput`、`MuDatetimeInput` 及 `MuCalendar` 的月份下拉）的顶栏高度、字号、间距与紧凑尺寸。
  2. 新增 `MuDatetimeInput`：左日期 / 右时间并排面板，草稿 + 「确定」提交，`min` / `max` 仅控日期。
  3. 修复 `week-picker.vue` 周悬停 / 选中背景不连续（`column-gap: 0` 被同特异性覆盖 + 亚像素细缝）。
  4. 修复 `time-picker.vue` 步进为 `0` 不隐藏列的问题（`time-input` 与 `datetime-input` 同步生效）。
- **硬约束**：
  - `min` / `max` 只控制日期，不控制到时间。
  - 参考现有 `date-input` / `time-input` 视觉与交互模式，保持操作自然。
  - 遵循仓库约定：纯 JS、`<script setup>`、`--mu-*` 变量、禁用态 `[disabled]`、文案走 `t()`。
- **非目标**：
  - 不改 `src/utils/date.js`、`date-core.js`、`use-date-grid.js`、`combo-wrapper.vue`、`dropdown-panel.vue`。
  - 不改 `MuCalendar` 内联大日历的 `40px` 顶栏与 `32px` 星期表头（仅收紧它的月份下拉 `.mu-date-dropdown`）。
  - 不新增日期时间范围选择（datetime-range）、键盘导航、触摸手势。
  - 暂不调整 `dropdown-panel` 在视口上下空间都不足时的裁剪行为。
- **收敛级别**：`standard`

---

## 决策记录

- **[已决] `min` / `max` 仅控日期** — 直接透传 `useDateCore` 与日期子面板，时间轮始终全部可选；删除原方案中的 `time-picker` `min`/`max`/禁用项/钳位逻辑、`dayTimeBounds` 及 `time-options.js` 中相关算法。
- **[已决] 统一所有下拉面板顶栏为 `32px` / `12px`** — 日期下拉工具栏启用现有 `tool-size="small"`（`24px` 按钮 + `p-half` 上下 `4px` = `32px`），与 `.mu-time-picker__header`（`32px`）自然等高，无需在 `datetime-input` 里强行拉高时间表头到 `40px`。
- **[已决] 紧凑日期下拉尺寸为 `268 × 236px`** — 原 `300px` 主要是被 `32px` 大按钮顶起来的；收紧后 7 列日期格 `33.7px` 宽、6 行月 `24px` 高、6 列月份格 `40px` 宽，兼顾紧凑与点击舒适度。
- **[已决] `time-input` 宽高不变（表头字号统一为 `12px`），`datetime-input` 内部单独收窄列宽** — 避免 1~2 列独立弹出时变成 `60 × 228px` / `112 × 228px` 的细长条；`time-picker` 仅将 `min-width` 由 `180px` 调整为 `156px`（减少窄输入框被 `overflow: hidden` 裁掉右列的情况），表头字号统一为 `12px`。
- **[已决] `datetime-input` 采用并排布局（`428 / 376 / 324 × 264px`）** — 顶栏（行 1，`32px`）贯通左右，内容区（行 2，`192px`）与底栏（行 3，`24px`）各占一行，高度与日期/时间下拉同处 `228~264px` 紧凑区间。
- **[已决] `week-picker` 改为行容器 `.mu-week-picker__row`** — 整行背景为单个圆角矩形，彻底消除 `4px` 断缝与亚像素细缝/叠色，同时删去 JS 悬停状态与 `nth-child` 圆角 hack。
- **[已决] `date-range-picker` 维持现有单元格结构** — 其 `column-gap: 0` 已通过复合选择器 `.mu-date-grid.mu-date-range-picker__*` 修复，且 `[in-range]` 使用不透明色 `--mu-primary-faint`（无半透明叠色暗线），仅同步下拉内 `28px` 星期表头高度。
- **[已决] `draftTime` 直接用 `String`（`ref('00:00:00')`）** — 无钳位逻辑后无需对象形态，直接 `v-model` 绑定 `<time-picker>`，避免多余 proxy 层。
- **[已决] 仅保留 `update:modelValue` 事件** — 与仓库内 `date-input`、`time-input`、`date-range-input`、`combo-wrapper` 保持一致，不额外新增 `change` / `clear` 事件。
- **[已决] `time-picker.vue` 保留 `internalChange` 标志** — 移除钳位后不再有父级同 flush 回写其他列的场景，保留现状改动最小。
- **[已决] `minuteStep` / `secondStep` 为 `0` 时隐藏对应列** — `time-input` 与 `datetime-input` 同步修复，与现有 `time-input` demo 说明一致。
- **[已决] 底部「现在」直接提交并收起** — 与 `date-input` 的「今日」行为保持一致。
- **[已决] `.mu-date-dropdown` 同步收紧 `date-input` / `date-range-input`（含 `calendar` 月份下拉）** — 全库日期下拉统一为 `268 × 236px`，比例一致。

---

## 一、统一视觉规范

所有下拉面板共享 `.mu-dropdown-panel` 的 `padding: var(--mu-half-spacing)`（`4px`）与圆角、阴影、暗色模式变量。

### 1.1 核心尺寸对照表（修改前 → 修改后）

| 维度 | 修改前 | 修改后（统一值） | 说明 |
|------|--------|------------------|------|
| 面板内边距 / 区块间距 | `4px` | `4px`（`--mu-half-spacing`） | 保持不变 |
| 顶栏高度（工具栏 / 时间表头） | 日期 `40px`、时间 `32px` | **统一 `32px`** | 日期用 `tool-size="small"`，与时间表头天然等高 |
| 顶栏底色 / 圆角 / 字号 | 日期 `14px`、时间 `14px` | `bg-strong`、`radius-control`、**`12px`**（`--mu-font-size-small`） | 含 `div` 纯文本标题与按钮标题，在 `datetime-input` 中左右完全一致 |
| 顶栏按钮水平内边距 | `11px`（`toolbar.scss` 覆写） | **`6px`**（仅日期下拉内） | 避免在 `260px` 内挤占标题与「本季度」空间 |
| 星期表头高度（下拉内） | `32px` | **`28px`**（CSS 变量 `--mu-date-head-height`） | 内联 `MuCalendar` 保持默认 `32px` |
| 日期下拉面板（`.mu-date-dropdown`） | `min-width: 300px; max-width: 400px; height: 250px` | **`width: 268px; height: 236px`** | 内容 `260 × 228px`：顶栏 `32` + 间距 `4` + 星期头 `28` + 日期体 `164` |
| `time-input` 下拉面板 | 宽 `anchor`，高 `228px`（`min-width: 180px`） | 宽 `anchor`，高 **`228px`**（`min-width: 156px`） | 宽高不变，表头字号统一为 `12px`；避免 `164~188px` 窄输入裁切第 3 列 |
| `datetime-input` 时间列宽 | `64px / 列`（3 列 `192px`） | **`52px / 列`**（3 列 `156px`、2 列 `104px`、1 列 `52px`） | 兼顾中文极简与英文 `"Second"` 不贴边 |
| `datetime-input` 时间轮可视区 | `7 × 28 = 196px` | **`7 × 26 = 182px`**（在 `192px` 行内垂直居中） | 顶栏锁定第 1 行，与工具栏严格齐平 |
| `datetime-input` 整面板 | `496 / 432 / 368 × 278px` | **`428 / 376 / 324 × 264px`** | 宽减 `68px`（`~14%`），高减 `14px` |
| 底栏高度（`time-input` / `datetime-input`） | `24px` | **`24px`**（`small` 按钮） | 保持不变 |

### 1.2 全面板汇总矩阵

| 组件 / 面板 | 尺寸（宽 × 高） | 顶栏 | 子表头 | 网格/滚轮区 | 底栏 | 备注 |
|------------|----------------|------|--------|------------|------|------|
| `MuDateInput`（date / week / month / quarter / year） | `268 × 236px` | `32px` | `28px`（date/week） | `164px`（日期体）/ `192px`（月/季/年） | 无 | 点击即提交收起 |
| `MuDateRangeInput` | `268 × 236px` | `32px` | `28px` | `164px`（`column-gap: 0`） | 无 | 区间高亮沿用 `--mu-primary-faint` |
| `MuTimeInput` | `anchor × 228px` | `32px` | 无 | `5 × 32 = 160px` | `24px`（确定） | `min-width: 156px` |
| `MuDatetimeInput` | `428 / 376 / 324 × 264px` | `32px`（贯通） | `28px`（左） | 左 `164px` / 右 `7 × 26 = 182px` | `24px`（预览 + 现在 + 确定） | 草稿 + 确定提交 |
| `MuCalendar`（内联） | 容器撑满 | `40px`（不变） | `32px`（不变） | 容器剩余高度 | 无 | 仅其月选择下拉跟随 `.mu-date-dropdown` |

### 1.3 子视图宽度余量核对（内容宽 `260px`）

- **`date-picker` / `week-picker` / `date-range-picker`（7 列）**：`(260 - 24) / 7 = 33.7px / 格`；6 行月行高 `(164 - 20) / 6 = 24px`（整像素），5 行月 `(164 - 16) / 5 = 29.6px`。
- **`month-picker`（6 列）**：`(260 - 20) / 6 = 40px / 格`，`"2026"`（~32px）与 `"12 月"`（~34px）单行舒展无挤压；2 年行 + 分割线 + 2 月行在 `192px` 内约 `41px / 行`。
- **`quarter-picker` / `year-picker`（4 列）**：`(260 - 12) / 4 = 62px / 格`，充裕。
- **`datetime-input` 1 列模式底栏（内容宽 `316px`）**：预览 `"2026-12-25 09"`（~95px）+「现在」+「确定」（~96px）共约 `191px`，余量 `> 120px`。

---

## 二、各模块详细设计

### 2.1 共享样式：`src/components/calendar/date-grid.scss`

将目前写在 `date-input.vue` 里、却被 `date-range-input.vue` 和 `calendar.vue` 共同引用的 `.mu-date-dropdown` 迁入 `date-grid.scss`（由 `calendar/index.js` 统一引入），并集中声明下拉变量：

```scss
.mu-date-dropdown,
.mu-datetime-dropdown {
  --mu-date-head-height: 28px;

  & > .mu-toolbar {
    font-size: var(--mu-font-size-small);

    & > .mu-button:not(.mu-tool-button) {
      padding: 0 6px;
    }
  }
}

.mu-date-dropdown {
  display: flex;
  flex-direction: column;
  gap: var(--mu-half-spacing);

  width: 268px;
  height: 236px;

  & > .mu-bar {
    border-radius: var(--mu-radius-control);
  }

  & > div:not(.mu-toolbar) {
    flex: 1 1 0;
  }
}
```

> Teleport 说明：`.mu-date-dropdown` 与 `.mu-datetime-dropdown` 直接挂在 `Teleport` 内的 `.mu-dropdown-panel` 元素上，自定义属性可正常级联到所有子 picker。

同步把 `date-picker.vue`、`week-picker.vue`、`date-range-picker.vue` 三处的 `__head` 高度统一改为：

```scss
height: var(--mu-date-head-height, 32px);
```

这样下拉内自动为 `28px`，内联 `MuCalendar` 保持默认 `32px`。

---

### 2.2 工具栏统一：`date-input.vue` / `date-range-input.vue`

- 两处 `<mu-toolbar>` 均增加 `tool-size="small"`：
  - `date-input.vue`：移除原 `<style>` 中重复的 `.mu-date-dropdown` 规则。
  - `date-range-input.vue`：仅加 `tool-size="small"`。
- `calendar.vue`：主工具栏不加 `tool-size="small"`，保持 `40px`；其月选择下拉自动继承新的 `.mu-date-dropdown`。
- `date-input` 标题在非网格视图（`year`/`month`/`quarter`）使用 `<div class="px-1x">`，通过 `.mu-date-dropdown > .mu-toolbar { font-size: var(--mu-font-size-small) }` 同步为 `12px`。

---

### 2.3 周选择器连续高亮：`src/components/calendar/week-picker.vue`

#### 问题根因
现行 `.mu-week-picker__body { column-gap: 0 }` 与 `.mu-date-grid { gap: var(--mu-half-spacing) }` 特异性相同（均为 `(0, 1, 0)`）；[src/components/index.js](../../../src/components/index.js) 中 `FormComponents`（经 `date-input` → `week-picker`）在 `CalendarComponents`（`date-grid.scss`）之前引入，同特异性下后者覆盖前者，导致实际仍存在 `4px` 列间距（实施前可在 demo 取一次 `.mu-week-picker__body` 的 `column-gap` 计算值留作验证记录）。且即便清零列间距，`260 / 7`、`292 / 7` 非整除，7 个半透明背景在亚像素边界仍可能产生细缝或叠色暗线。

#### 修改方案
将 `data` 按 7 个一组切为 `rows`（每项 `{ rowIndex, disabled, cells }`），用 `.mu-week-picker__row` 包裹每周：

```html
<div class="mu-week-picker__body">
  <div
    v-for="row in rows"
    :key="row.rowIndex"
    class="mu-week-picker__row"
    :selected="row.rowIndex === selectedRow || null"
    :disabled="row.disabled || null"
    @click="onRowClick(row)">
    <div
      v-for="cell in row.cells"
      :key="cell.date"
      class="mu-date-cell"
      :muted="cell.prev || cell.next"
      :present="cell.present">
      {{ cell.date }}
    </div>
  </div>
</div>
```

对应样式：

```scss
.mu-week-picker__head {
  grid-template-columns: repeat(7, 1fr);
  place-items: center;

  height: var(--mu-date-head-height, 32px);

  font-weight: 600;
  color: var(--mu-text-color-soft);
}

.mu-week-picker__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--mu-half-spacing);
}

.mu-week-picker__row {
  cursor: pointer;

  display: grid;
  flex: 1;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--mu-half-spacing);

  border-radius: var(--mu-radius-control);

  &:hover {
    background-color: var(--mu-gray-translucent);
  }

  &[selected] {
    color: var(--mu-primary-color);
    background-color: var(--mu-primary-translucent);
  }

  &[disabled] {
    pointer-events: none;
    color: var(--mu-text-color-muted);
  }

  & > .mu-date-cell {
    background-color: transparent;
    border-radius: 0;
  }

  & > .mu-date-cell:hover {
    background-color: transparent;
  }
}
```

#### 附带简化与细节
- 删除 `hoveredRow` ref、`@mouseenter` / `@mouseleave`、`row-hover` / `row-selected` 属性、`nth-child(7n + 1)` / `nth-child(7n)` 圆角 hack。
- 周头与周体均保留正常 `gap: var(--mu-half-spacing)`，列中心线与 `date-picker` 完全一致。
- `onRowClick(row)` 取 `row.cells[0]`（若 `prev` 为真则取当月 1 日），逻辑与原 `onCellClick` 等价。
- 选中行内 `[muted]` / `[present]` 仍遵循 `date-grid.scss` 的既有文字色优先级；`[disabled]` 行内的日期格须保持 muted 文字色（`.mu-week-picker__row[disabled] > .mu-date-cell { color: var(--mu-text-color-muted); }`，避免选中行禁用时 `[present]` 颜色干扰）。

---

### 2.4 时间列纯函数：`src/components/calendar/time-options.js`（新增）

去除边界相关逻辑后仅保留 3 个纯函数（约 30 行）：

| 函数 | 职责 |
|------|------|
| `buildTimeColumns({ minuteStep, secondStep })` | 生成可见列数组（`key`、`label`、`values`）；`step === 0` 的列剔除，`values` 为 `0..Math.ceil(60 / step) - 1` 乘以 `step` |
| `toTimeFormat(columns)` | 按可见列返回 `'HH'` / `'HH:mm'` / `'HH:mm:ss'` |
| `snapTime(time, columns)` | 可见列各自取**最近步进值**，上溢时**钳位到该列最大值**（如步进 `15` 时 `58` → `45`，不进位到 `60` 或下一小时）；隐藏列补 `0`；**固定返回 `'HH:mm:ss'` 格式字符串**（统一口径，不随隐藏列截断） |

---

### 2.5 时间轮扩展：`src/components/calendar/time-picker.vue`

最小必要改动（不含 `min` / `max` / 禁用 / 钳位）：

1. **可选列**：列列表改由 `buildTimeColumns(props)` 生成；表头、滚轮列与冒号分隔符（`cols.length - 1` 个）均随列数动态渲染。现有 `.mu-time-picker__flag > :first-child { margin-inline: auto }` 与 `> :last-child { margin-right: auto }` 在 3 列（2 个冒号落在 `1/3`、`2/3`）和 2 列（1 个冒号同时命中左右 `auto`，居中于列边界 `1/2`）下均对齐正确，无需改动定位方式。
2. **动态可视行数**：新增 `rows` prop（默认 `5`，奇数）。
   - 空占位数量 `pad = (props.rows - 1) / 2`，`padItems` 与 `syncFromScroll` 共用该值。
   - `.mu-time-picker` 根元素内联绑定 `:style="{ '--rows': rows }"`；`.mu-time-picker__body` 高度改为 `calc(var(--cell-height) * var(--rows, 5))`。
   - 选中带 `.mu-time-picker__flag` 改为 `top: calc((100% - var(--cell-height)) / 2)`。
3. **顶栏字号对齐**：`.mu-time-picker__header` 增加 `font-size: var(--mu-font-size-small);`（`12px`），与日期下拉 `tool-size="small"` 工具栏视觉一致。
4. **宽度底线**：`.mu-time-picker` 的 `min-width` 由 `180px` 改为 `156px`（保留 `max-width: 240px`），避免 `164~188px` 窄 `time-input` 下右列被裁切，同时防止 1~2 列独立弹出过窄。
5. **定位时机与 `behavior`**：
   - `scrollToCenter(key, v, behavior = 'smooth')` 支持 `behavior` 参数。
   - 保留现有 `debounce(100)` 防抖定位（不加 `clientHeight > 0` 早退守卫，避免展开时同步触发的 `updatePosition` 在隐藏期被跳过而失去补定位）；收起期间外部改值由宿主在 `@dropdown:show` 中显式调用 `picker?.updatePosition()` 补齐。
   - 保留 `internalChange` 标志不改动。

`src/components/form/time-input.vue`：无需改结构，透传 `minuteStep` / `secondStep` 后自动获得「步进为 `0` 隐藏列」行为。

---

### 2.6 新增组件：`src/components/form/datetime-input.vue`

#### 面板布局（严格齐平的 3 行网格）

```
┌─ .mu-datetime-dropdown（428 × 264，padding 4，gap 4）────┐
│ ┌ 工具栏 260×32 ───────────────┐ ┌ 时间表头 156×32 ┐ │  ← 行 1：32px 严格齐平
│ │ 2026 年 12 月 ⌄   今日  ⌃ ⌄ │ │  时   分   秒   │ │
│ └──────────────────────────────┘ └─────────────────┘ │
│ ┌ 日期区 260×192 ──────────────┐ ┌ 时间轮 156×182 ──┐ │  ← 行 2：192px
│ │ 日  一  二  三  四  五  六    │ │       10         │ │    时间轮垂直居中
│ │ 日期格（6行×24px / 5行×29.6）│ │   09  30  00 ◀───│ │    （上下各留 5px）
│ └──────────────────────────────┘ └─────────────────┘ │
│ ┌ 底部 420×24 ──────────────────────────────────────┐ │  ← 行 3：24px
│ │ 2026-12-25 09:30:00                 现在   [确定]  │ │
│ └───────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

- 网格定义（写在 `datetime-input.vue` 的 `<style>` 中）：
  - `display: grid;`
  - `grid-template-columns: 260px calc(52px * var(--time-cols, 3));`
  - `grid-template-rows: 32px 192px 24px;`
  - `gap: var(--mu-half-spacing);`
  - `width: max-content;`
  - `--time-cols` 经 `<combo-wrapper :dropdown-style="{ '--time-cols': columns.length }">` 传入（`dropdown-panel.vue` 会将 `$attrs.style` 合并到 Teleport 面板元素上）。
- 时间区实现方式：
  - 最简方案：在 `.mu-datetime-dropdown .mu-time-picker` 上设 `display: contents`，让 `.mu-time-picker__header` 直接落入**行 1 列 2**（`32px`），`.mu-time-picker__body` 直接落入**行 2 列 2**（`align-self: center`）。
  - *注*：因为 `.mu-time-picker` 自身声明了 `--cell-height: 32px`，必须在 **`.mu-datetime-dropdown .mu-time-picker`**（或直接在其子元素 `.mu-time-picker__body`）上覆写 `--cell-height: 26px`，并传入 `:rows="7"` prop（勿只挂在 `.mu-datetime-dropdown` 上，否则会被 `.mu-time-picker` 自身的默认值盖掉）。
  - `.mu-datetime-dropdown .mu-time-picker` 写在 `datetime-input.vue` 的 `<style>` 中，特异性高于 `.mu-time-picker`（不依赖 import 顺序）；同时可声明 `min-width: 0; max-width: none; background: none;`。
  - 宽度随列数自然变化：3 列 **`428px`**、2 列 **`376px`**、1 列 **`324px`**，高度固定 **`264px`**。
- 底部栏（跨两列 `grid-column: 1 / -1`）：flex 行，左预览文案 `1fr`（`font-size: var(--mu-font-size-small)`，空值加 `[muted]` 属性显示占位提示），右「现在」（`text` / `small`）+「确定」（`color="primary"` / `small`），间距 `--mu-inline-spacing`。

#### Props 与事件

| 名称 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `v-model` | `Date \| String \| null` | `null` | 类型由 `valueType` 决定 |
| `valueType` | `'date' \| 'string'` | `'date'` | 来自 `dateProps` |
| `valueFormat` | `String` | `'yyyy-MM-dd HH:mm:ss'` | 字符串值的序列化格式 |
| `format` | `String` | `null` | 输入框显示格式；缺省为 `yyyy-MM-dd ${toTimeFormat(columns)}` |
| `minuteStep` / `secondStep` | `Number` | `5` | 来自 `timeStepProp`；为 `0` 隐藏对应列 |
| `weekStartsOn` / `min` / `max` | — | — | 来自 `dateProps`；**仅控制日期** |
| `dropdownClass` | any | — | 同 `date-input` |

- `dropdown-icon="calendar"`；`dropdown-width` 不取 `anchor`，由面板内容撑开。
- 事件：仅 `update:modelValue`（通过 `defineModel` + `useFieldModel` 联动表单校验），与兄弟输入组件一致。

#### 状态与读写逻辑

```js
const rawModel = defineModel({ type: [Date, String] })
const model = useFieldModel(rawModel).modelProxy

const picker = shallowRef()
const draftDate = shallowRef(null)      // 零点 Date 或 null
const draftTime = ref('00:00:00')       // 直接绑定 <time-picker ref="picker">
const core = useDateCore(draftDate, reactive({
  valueType: 'date',
  min: toRef(props, 'min'),
  max: toRef(props, 'max')
}))
```

- **解析助手 `parseInputDate(value)`**（组件内小函数，不改动 `src/utils/date.js`）：
  - `value` 为 `Date` 直接返回；
  - 优先用正则匹配本地日期 / 日期时间格式 `/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/`，按 `new Date(y, m - 1, d, h || 0, mi || 0, s || 0)` 构造（同时规避 UTC+8 下 `new Date('2026-12-25')` 偏移为 `08:00:00`，以及 Safari 对空格分隔非 ISO 字符串的兼容风险）；
  - 其余自定义格式交由 `toDate(value)`；若 Safari 实测对自定义 `valueFormat` 解析失败，则回退为按 `props.valueFormat` 的 token（`yyyy` / `MM` / `dd` / `HH` / `mm` / `ss`）构建正则做本地解析（仍局限在 `datetime-input.vue` 内，不改 `src/utils/date.js`）。
- **`reset()` 与展开定位**：
  - `reset()` 触发时机：外部 `rawModel` 变化（`watch(rawModel, reset)`）、提交后、以及 `@dropdown:show`。
  - **`@dropdown:show` 顺序**：先执行 `reset()`，再调用 `picker.value?.updatePosition()`（同 `time-input.vue`），确保「收起期间外部改值 → 再展开」时时间轮能重新定位。
  - `const d = parseInputDate(rawModel.value)`
  - `draftDate.value = d ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : null`
  - `draftTime.value = d ? snapTime(toTimeObject(d), columns.value) : snapTime({ hour: 0, minute: 0, second: 0 }, columns.value)`
- **`combine(date, timeStr)`**：合并 `date` 年月日与 `toTimeObject(timeStr)` 时分秒（隐藏列补 `0`）；`valueType === 'string'` 时按 `valueFormat` 经 `toDateString` 输出。所有写入（「确定」「现在」、手输）均经 `useFieldModel` 返回的 `model` proxy，保证表单校验联动。
- **输入框显示（`comboValue.get()`）**：**必须**使用 `toDateString(parseInputDate(rawModel.value), displayFormat.value)`，**不要**直接传 `rawModel.value` 给 `toDateString`（避免外部传入纯日期字符串 `'2026-12-25'` 时在 UTC+8 下回显成 `08:00:00`）。
- **提交守卫**：
  - `confirmDisabled = computed(() => !draftDate.value || isValueOutOfRange(toDateObject(draftDate.value), 'date', props))`
  - `todayDisabled = computed(() => isValueOutOfRange(todayObj, 'date', props))`（工具栏「今日」与底栏「现在」共用同一个 computed）。
- **`editable` 手输路径（输入期暂存，`@blur` / `@enter` 提交）**：
  - 不改 `combo-wrapper.vue`；组件内维护 `let pendingInput = null`。
  - `comboValue.set(v)`：若 `v == null`（`clearable` 点击清空），立即 `pendingInput = null; model.value = null`；否则仅暂存 `pendingInput = v`，**不写 `model`**（避免输入 `'2026-12-25'` 后敲空格即被补成 `'2026-12-25 00:00:00'` 且光标跳到末尾）。
  - `@blur` / `@enter` 调用 `commitInput()`：若 `pendingInput != null`，空串清空 `model.value = null`，否则经 `parseInputDate(pendingInput)` 解析，有效且日期在 `[min, max]` 内则写入完整日期时间（保留时间），无效或越界则丢弃；最后置 `pendingInput = null` 并调 `wrapper.value?.syncInput()` 回显。
  - 点击「确定」「现在」提交时同步置 `pendingInput = null`，防止残留文本在失焦时覆盖已提交值。
- **月视图**：点击工具栏标题切换 `month-picker`（仅替换左侧日期区，右侧时间轮保持可见可用），选月后回到 `date-picker`，`draftDate` 不变。

#### 交互速查

| 操作 | 行为 |
|------|------|
| 点日期格 | 设 `draftDate`（游标跟随），保留 `draftTime`，不收起 |
| 滚动 / 点时间项 | 更新 `draftTime`，不收起 |
| 点「今日」 | `draftDate` 设为今天（走 `core.updateModelValue`），保留 `draftTime`，不收起 |
| 点「现在」 | 取当前本地时间（各列 `snapTime` 取整）→ 直接写入 `model` 并收起 |
| 点「确定」 | `combine(draftDate, draftTime)` 写入 `model` 并收起 |
| 点外部 / ESC | 收起并丢弃草稿；下次展开从 `model` 重新 `reset()` |
| `clearable` 清空 | `model.value = null`，`watch(rawModel, reset)` 触发 `reset()` 回到空值态 |

---

## 三、改动清单

| 文件 | 变更 | 说明 |
|------|------|------|
| `src/components/calendar/date-grid.scss` | 修改 | 迁入 `.mu-date-dropdown`（`268 × 236`），统一 `.mu-date-dropdown` / `.mu-datetime-dropdown` 的 `--mu-date-head-height: 28px` 与小工具栏样式 |
| `src/components/calendar/date-picker.vue` | 修改 | `__head` 高度改用 `var(--mu-date-head-height, 32px)` |
| `src/components/calendar/date-range-picker.vue` | 修改 | `__head` 高度改用 `var(--mu-date-head-height, 32px)` |
| `src/components/calendar/week-picker.vue` | 修改 | 改用 `.mu-week-picker__row` 行容器，删除 `hoveredRow` 与 `nth-child` 圆角 hack；`__head` 高度改用变量 |
| `src/components/calendar/time-options.js` | 新增 | `buildTimeColumns` / `toTimeFormat` / `snapTime` |
| `src/components/calendar/time-picker.vue` | 修改 | 可选列、`rows`（内联 `--rows`）、占位与选中带动态计算、`header` `12px`、`min-width: 156px` |
| `src/components/form/date-input.vue` | 修改 | 工具栏加 `tool-size="small"`；删除已迁出的 `.mu-date-dropdown` |
| `src/components/form/date-range-input.vue` | 修改 | 工具栏加 `tool-size="small"` |
| `src/components/form/datetime-input.vue` | 新增 | 并排面板、草稿状态、快捷入口、`parseInputDate` |
| `src/components/form/index.js` | 修改 | 导出 `MuDatetimeInput` |
| `src/langs/zh.js`、`src/langs/en.js` | 修改 | 新增 `Datetime.NOW`（`现在` / `Now`）、`Datetime.NO_DATE`（`请选择日期` / `Select date`） |
| `demo/src/form/datetime-input/` | 新增 | 演示页（`main-view.vue` + `main.js`） |
| `demo/src/catalog.js`、`demo/README.md` | 修改 | 登记新演示页与地址 |

未改动文件：`src/utils/date.js`、`src/components/calendar/date-core.js`、`use-date-grid.js`、`calendar.vue`、`time-input.vue`、`combo-wrapper.vue`、`dropdown-panel.vue`。

---

## 四、边界情况清单

| 场景 | 预期行为 |
|------|----------|
| 空值展开 `datetime-input` | 日期游标落在钳位后的当月；时间轮 `00:00:00`；预览显示占位文案；「确定」禁用 |
| 已有值展开 / 收起期间外部改值后再展开 | 日期高亮；`@dropdown:show` 先 `reset()` 再 `picker.updatePosition()`，时间轮定位到新值（不因隐藏期 `display: none` 停在旧位置） |
| 表单校验联动 | 包裹在 `mu-form-field` 中时，点「确定」「现在」或手输写入均经 `useFieldModel` proxy 触发校验 |
| 外部传入非步进时间（如 `09:37:00`，步进 `5`） | `snapTime` 取最近步进值 `09:35:00`；直接点「确定」回写取整值 |
| `snapTime` 上溢（如 `14:58`，步进 `15`） | 钳位到该列最大值 `14:45`，不进位到 `60` 或 `15:00` |
| `minuteStep` / `secondStep` 为 `0` | 隐藏对应列，提交值该位为 `0`，显示格式自动收窄为 `HH:mm` / `HH` |
| `min` / `max` 仅控日期 | 边界日当天全时段可选；范围外日期禁用不可点；外部传入越界日期时「确定」禁用 |
| `min` / `max` 为纯日期字符串（如 `'2026-12-25'`） | 经 `date-bounds.js` 的 `toDateObject` 按日比较，与 `date-input` 一致 |
| `editable` 手输 `'2026-12-25'` | 输入过程中不触发回写、不补 `00:00:00`、不跳光标；回车或失焦后按本地 `new Date(2026, 11, 25)` 解析为 `00:00:00`（不会偏移成 `08:00:00`） |
| `min > max` | 全部日期禁用，「今日」「现在」禁用，无法提交 |
| `week-picker` 悬停 / 选中 / 跨月周 | 整行单块连续圆角背景，无 `4px` 断缝、无亚像素细缝或叠色暗线 |
| `date-input` 的 `month` / `quarter` / `year` 视图 | 在 `268 × 236px` 下无文字截断/换行（重点核查 `"12 月"`、`"本季度"`、英文 `"This Quarter"`） |
| `time-input` 窄输入框（如 `164~188px`） | `min-width: 156px` 下 3 列完整显示不被裁切 |
| `time-input` `second-step="0"` | 秒列隐藏，仅显示时、分两列 |
| `MuCalendar` 内联页面 | 主工具栏保持 `40px`、星期头保持 `32px`；点击月份标题弹出的月选择下拉为 `268 × 236px` |
| 暗色模式 | 全走 `--mu-*` 变量，无新增硬编码色值 |

---

## 五、验证计划

1. **静态检查**：`npx eslint`（限 `src` 与 `demo/src`）与 `npx stylelint` 对全部改动文件退出码 `0`。
2. **视觉与交互回归**（重启 `demo:build` 后带 cache-bust 参数访问）：
   - `/form/datetime-input/`：基础流程（选日期不收起 → 调时间 → 确定 / 点外部丢弃）、**收起期间外部改值后再展开定位**、**`mu-form-field` 表单校验联动**、快捷入口（今日保留时间 / 现在直接提交）、`HH:mm:ss` / `HH:mm` / `HH` 三种列数尺寸（`428 / 376 / 324 × 264px`）、两列冒号位置与顶栏齐平、仅日期 `min`/`max`、月视图、`clearable`、禁用、`editable` 手输 `'2026-12-25'` 敲空格续输时间不打断不跳光标 + 回车/失焦提交（自定义 `valueFormat` 在 Safari 实测，失败则启用 token 正则回退）、暗色模式。
   - `/form/date-input/`：`date` / `week`（实施前先取 `.mu-week-picker__body` 的 `column-gap` 计算值留档；改后验证连续整行高亮、无断缝无叠色、禁用周）/ `month`（`"12 月"` 不挤）/ `quarter`（`"本季度"` 不挤）/ `year` 五种视图尺寸均 `268 × 236px`。
   - `/form/date-range-input/`：`268 × 236px`、`column-gap: 0` 连续区间高亮。
   - `/form/time-input/`：宽高不变（`anchor × 228px`）、表头 `12px`、`second-step="0"` 隐藏秒列且冒号居中于 `1/2`、`164px` 宽输入框不裁切。
   - `/data/calendar/`：内联顶栏 `40px` 与星期头 `32px` 不受影响，月份下拉跟随紧凑尺寸。
3. **文档与清单（实施完成并经用户确认后执行）**：
   - 更新 `skills/mussel-ui/references/components/form.md`、`docs/quick-reference_components.md`、`docs-site/components/`（新增 `datetime-input.md`），并核对 `time-input`「步进为 0 隐藏列」描述。
   - 更新 `demo/README.md` 的页面地址清单。
