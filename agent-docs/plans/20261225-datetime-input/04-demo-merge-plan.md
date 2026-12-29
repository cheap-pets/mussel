# 方案：日期时间类下拉框 Demo 页面合并与精简

> 范围：仅规划 demo 页面合并与精简方案，本文档产出阶段不改动 demo 源码。
> 合并目标：`MuDateInput`、`MuDateRangeInput`、`MuTimeInput`、`MuDatetimeInput`。

## 一、现状与冗余分析

合并前 3 个页面（按 03 方案补齐 `datetime-input` 后将达 4 个页面）：

| 现页面 | section 数 | 冗余 / 瑕疵 |
|--------|-----------|------------|
| `demo/src/form/date-input/` | 7 | `week` 格式行与「选择类型」重复；「手输文本回车」未传 `editable`（实际只读无法输入）；独立「周起始日」「清空」「禁用」可收拢 |
| `demo/src/form/date-range-input/` | 6 | 「清空」「显示格式」「空值」各占一节或一行，信息量低；与 `date-input` 重复演示 `format` / `value-type="string"` / `disabled` |
| `demo/src/form/time-input/` | 4 | 「显示格式」与「仅小时」拆为两节；仅小时样例仍写 `format="HH:mm"` 与隐藏列行为不符；「手输文本回车」未传 `editable` |
| `demo/src/form/datetime-input/`（缺失） | — | 尚未创建 |

**问题**：分散在 3~4 页后既不便横向对照统一后的视觉尺寸（`32px` 顶栏、`28px` 星期头、`268×236` / `anchor×228` / `428×264`），又重复堆砌 `clearable`、`disabled`、`format`、`value-type="string"`、`min`/`max` 等共性能力。

---

## 二、合并后的页面规划

- **目录**：`demo/src/form/date-time/`（含 `main-view.vue` + `main.js`），与 `form/selection`（聚合多选择控件）命名风格一致。
- **catalog 登记**：
  - `path`: `'form/date-time'`
  - `title`: `'日期时间输入'`
  - `desc`: `'DateInput / DateRangeInput / TimeInput / DatetimeInput'`
- **待移除目录**：
  - `demo/src/form/date-input/`
  - `demo/src/form/date-range-input/`
  - `demo/src/form/time-input/`
- **页面数变化**：`catalog.js` 与 `demo/README.md` 同步删除旧 3 项、新增 1 项（总页数 `44 → 42`）。

---

## 三、章节设计（共 7 个 section，符合 demo/README.md `≤ 8` 约定）

| # | 章节标题 | 布局 | 覆盖组件与内容 | 承担的验证点 |
|---|---------|------|---------------|-------------|
| 1 | **基础用法** | 2×2 网格或换行行 + 值回显 | 4 个组件各 1 个（均带 `clearable`，初值 `null`）：<br>- `mu-date-input`<br>- `mu-date-range-input`<br>- `mu-time-input`（`:second-step="15"`）<br>- `mu-datetime-input` | 横向对照顶栏 `32px/12px`、星期头 `28px`、三类面板尺寸；空值清空；`datetime-input` 点日期不收起、调时间、点「确定」提交、点外部丢弃草稿 |
| 2 | **日期选择类型与周起始日** | 横排 | 仅 `mu-date-input`：`type="week"`（`format="yyyy-MM-Ww"`）、`type="month"`、`type="quarter"`、`type="year"`、以及 `week-starts-on="1"` | `week-picker` 整行连续高亮无断缝无叠色；`268×236` 下 `"12 月"` / `"本季度"` 不挤不换行；周一为首列对照 |
| 3 | **时间精度与步进** | `vertical`（2 行） | 行 1：`mu-time-input`（`second-step="0" format="HH:mm"`、`minute-step="0" second-step="0" format="HH"`）<br>行 2：`mu-datetime-input`（`second-step="0"`、`minute-step="0" second-step="0"`） | 步进 `0` 隐藏对应列；2 列冒号居中 `1/2`；`datetime-input` 宽度 `376px` / `324px`、底栏不拥挤；修正原 `time-input` 仅小时错写 `format="HH:mm"` |
| 4 | **格式化与字符串值** | `vertical` | 统一展示 `value-type="string"` + 自定义 `format`（`/` 分隔）：<br>- `mu-date-input`（`yyyy-MM-dd` / `yyyy/MM/dd`）<br>- `mu-date-range-input`（同上）<br>- `mu-datetime-input`（`yyyy-MM-dd HH:mm:ss` / `yyyy/MM/dd HH:mm:ss`） | 一次讲清 `value-format`（数据值）与 `format`（显示值）分工，消除多页重复 |
| 5 | **可选范围（`min` / `max`）** | `vertical` | 统一使用 `2026-10-01 ~ 2026-10-31`（天然晚于/早于当前日期，`todayDisabled` 可直接验证）：<br>- `mu-date-input`<br>- `mu-date-range-input`（加 `editable clearable`）<br>- `mu-datetime-input`（边界日全时段可选、「今日」「现在」禁用）<br>- `mu-date-range-input`（预置越界起点 `2026-09-25`） | 范围外日期置灰不可点；`datetime-input` 仅控日期；越界起点不拦截另一侧选择；「今日」「现在」共用禁用态 |
| 6 | **表单校验联动** | `mu-form` | 简洁 `mu-form` + `mu-form-field` 必填校验：`mu-date-input`、`mu-time-input`、`mu-datetime-input` + 「校验」按钮 | 验证 `useFieldModel` 在选择、确定、现在、清空后均触发校验状态更新 |
| 7 | **边界与回归**（`regression`） | `vertical` | 4 行收口：<br>1. **`editable` 手输**：`date-input`、`time-input`、`datetime-input`（均显式传 `editable`；`datetime-input` 提示输入 `'2026-12-25'` 敲空格续输时间、回车/失焦提交）<br>2. **外部改值与窄宽**：`datetime-input` 配「设为 14:30」按钮；`time-input` `style="width: 164px"`<br>3. **范围半选**：`date-range-input` 仅 `startDate`（`endDate: null`）<br>4. **禁用态**：4 个组件横排 `disabled` | 补齐旧 demo 漏传 `editable` 的问题；验证收起期间外部改值后再展开重定位；验证 `164px` 窄 `time-input` 不裁切第 3 列；集中展示禁用态 |

### 删除项汇总（去重依据）

- 合并前 3 页各自的独立「基础用法」「清空」「显示格式」「字符串值」「禁用」section；
- `date-input` 中与「选择类型」重复的 `week` 格式行；
- `date-range-input` 中独立的「空值」占位行（基础用法初值即为 `null`）；
- `time-input` 中拆开的「显示格式」与「仅小时」两节；
- `time-input` 原仅小时样例的错误 `format="HH:mm"`。

---

## 四、实施清单

| 文件 | 变更 | 说明 |
|------|------|------|
| `demo/src/form/date-time/main-view.vue` | 新增 | 按上述 7 个 section 编写合并演示页 |
| `demo/src/form/date-time/main.js` | 新增 | 标准入口（`createVueApp(MainView)`） |
| `demo/src/form/date-input/` | 删除 | 内容已并入 `form/date-time` |
| `demo/src/form/date-range-input/` | 删除 | 内容已并入 `form/date-time` |
| `demo/src/form/time-input/` | 删除 | 内容已并入 `form/date-time` |
| `demo/src/catalog.js` | 修改 | 用 `form/date-time` 替换原 3 项 |
| `demo/README.md` | 修改 | 同步更新页面总数（`44 → 42`）与「表单 form」地址清单 |

实施后须重启 `npm run demo:build`，并按 `/form/date-time/`（加 cache-bust 参数）访问验证。

---

## 五、附：实施检查遗留注意点

在实施合并 demo 页前，先补齐当前源码检查发现的 **1 处漏改**：

- `src/langs/zh.js` 与 `src/langs/en.js` 缺少 `Datetime.NOW`（`现在` / `Now`）与 `Datetime.NO_DATE`（`请选择日期` / `Select date`），`datetime-input.vue` 已引用这两个键，不补会导致底栏显示原始键名。

其余实现经静态核对与 `eslint` / `stylelint`（均 exit 0）通过，无阻塞问题。
