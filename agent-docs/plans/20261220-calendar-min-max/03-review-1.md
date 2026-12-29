# 设计评审报告 1：calendar / date-input / date-range-input 的 min / max

- 评审对象：`02-design.md`
- 评审范围：全文
- 收敛级别：standard
- 结论：**采纳 3 条，暂缓 2 条，拒绝 1 条**；均为设计文档修订，不阻塞整体方案结构。`02-design.md` 本轮未改动，变更见下，待确认后回写。

## 裁决结果

| # | 级别 | 意见 | 裁决 | 理由 |
|---|------|------|------|------|
| 1 | P1 | 禁用背景用 `--mu-bg-disabled`，不用 `--mu-bg-muted` | 采纳 | 与决策记录自称的 `button.scss` 约定不符；与可点的 `muted` 格仅差 4% 透明底 |
| 2 | P1 | 手输越界被拒后须回写输入框回显 | 采纳（更新原暂缓项，有新证据） | 回显与 `model` 失配在失焦后持续存在，属主路径（手输）上的静默错误 |
| 3 | P2 | `selected + disabled` 不能留「可按需」，须定规则 | 采纳 | 实施规格不应留未决项；现写法三个 picker 表现不一致 |
| 4 | P2 | `date-range-picker` 的 `[in-range][disabled]` 不置灰 | 暂缓 | 仅外部传入或动态收紧时出现；修复成本高于收益 |
| 5 | — | `month/quarter/year` 视图无选中时十年页不定位 | 暂缓（沿用原记录） | 钳位只覆盖 date / week / month 视图；触发条件低频 |
| 6 | — | 禁用格 `mouseenter` 置空逻辑永不触发 | 拒绝 | `pointer-events: none` 下事件不到达；残留预览与既有网格间隙行为一致 |

### 1. 禁用背景变量（采纳，P1）

- 现象：§1 决策记录与 §5 用 `--mu-bg-muted`。
- 原因：`src/components/button/button.scss:127` 的 `[disabled]` 用 `--mu-bg-disabled`（12%），记录中「与 `button.scss` 一致」不成立。`muted`（上下月日期）与 `disabled` 文字同为 `--mu-text-color-muted`，仅差 4% 透明底，浅色主题下难以区分「可点的灰字」与「不可点的灰字」，直接影响成功标准「超出置灰」。
- 修复：`.mu-date-cell[disabled]` 的 `background-color` 改为 `var(--mu-bg-disabled)`；决策记录同步改写。

### 2. 手输越界后的回显（采纳，P1）

- 对应：standard 级「关键边界做必要校验并清晰报错」。
- 触发：`min=2026-10-01`、`max=2026-10-31`、`model=2026-10-15`，用户在输入框键入 `2027-01-05`。
- 影响：`updateModelValue` 拒绝后无响应式变更 → 不重渲 → `<input>` 保留 `2027-01-05`，`model` 仍为 `2026-10-15`。`input.js` / `combo-wrapper.vue` 无 `blur` / `change` 回写，失焦后持续失配，提交值与所见不一致。与现有「不可解析文本 → `model` 置 `null` → 回显清空」不同，守卫新增了一类静默失配。
- 新证据（相对原 [暂缓]）：失配不限于编辑瞬间；且失配结果是提交值与显示值不同，不只是回显未重置。
- 最小修复：拒绝分支回写回显。`date-input.vue`、`date-range-input.vue` 的 `comboValue` setter 在被拒后 `nextTick` 内将原生 `<input>.value` 复位为 `comboValue.value`（经 `wrapper` 取元素，或在 `combo-wrapper.vue` 暴露一个复位方法，二选一由实施时定）。`updateModelValue` / `setRange` 被拒时返回 `false` 以供调用方识别。
- 若维持暂缓：影响为上述失配，不阻断实施。

### 3. `selected + disabled` 规则（采纳，P2）

- 现象：§5 末尾写「可按需补充」。
- 原因：现写法下 `date-picker` 的 `[disabled]` 置尾覆盖 `[selected]` 背景；`week-picker` 的 `.mu-week-picker__body .mu-date-cell[row-selected]`（0,3,0）保留主色背景；`date-range-picker` 端点带 `selected`，走 `date-picker` 的结果。同一「持有越界值」状态三种表现，且边界清单已把「动态收紧后已有越界 `model`」列为支持场景。
- 修复（定一条规则）：`selected + disabled` 保留选中背景、文字置灰、不可点。
  - `date-grid.scss` 的 `&[disabled]` 之后追加 `&[selected][disabled] { background-color: var(--mu-primary-translucent); }`。
  - `week-picker.vue` 现有 `[row-selected][disabled]` 只覆盖 `color`，背景已是主色，与规则一致，无需再改。
  - §5 的「可按需」改为上述确定表述。

### 4. `[in-range][disabled]`（暂缓，P2）

- 触发：区间端点在界内、区间跨越 `min` / `max`（如 `model` 为 10-01 ~ 11-05，`max=10-31`），仅外部传入或动态收紧时出现。
- 现设计：`.mu-date-range-picker__body .mu-date-cell[in-range]`（0,3,0）压过 `[disabled]`，越界的区间内日期保持 `--mu-primary-faint`、不可点、不置灰。
- 裁决：正常交互无法构造该状态，不处理；记入决策记录。

### 5. 十年页默认定位（暂缓，沿用）

钳位只作用于 `displayYear` / `displayMonth`；`type="quarter"` / `"year"` 且边界不在当前十年时，打开面板年份格仍全禁用，靠单侧箭头翻回。原判断成立，不重提。

### 6. 禁用格 `mouseenter`（拒绝）

- `[disabled]` 已有 `pointer-events: none`，`mouseenter` 不会在禁用格触发，§3.2 / §3.6 的 `onCellEnter` 置空分支为不可达代码。
- 从可点格移入禁用格时预览停留，与移入网格间隙的既有行为一致，不构成缺陷。
- 保留无害，不要求修改；若实施时删减，不影响方案。

## 已核对无问题

- `toDateObject('非法字符串')` → `isDate` 校验 `isNaN` → `null`，单侧退化为无限制，与边界清单一致。
- `--mu-bg-disabled`、`--mu-text-color-muted`、`--mu-primary-translucent` 明暗主题均有定义（`root.scss`）。
- `date-grid.scss` 经 `calendar/index.js` 全局引入，`.mu-date-cell[disabled]` 对 6 个 picker 的箭头格与年份/月份/季度格生效。
- `mu-button` / `mu-icon-button` 均有 `disabled` prop。
- `week-picker` 首行提交「当月 1 号」时，`getWeekBounds` 得到同一周，与 `updateModelValue` 的周交集判定一致，不误拦。
- 十年箭头公式、`clampDate` 对倒置区间的处理、`date-core` 的 `watchEffect` 依赖（含 `bounds`）、`setRange` 仅校验变更侧的逻辑，均核对通过。
- `dateProps` 仅被 `calendar.vue`、`date-input.vue`、`date-range-input.vue` 使用，子面板清单无遗漏。

## 方案变更（仅修改部分）

1. §1 决策记录「禁用态样式」条：`--mu-bg-muted` → `--mu-bg-disabled`；§5 代码同步。
2. §5：追加 `&[selected][disabled]` 规则，删除「可按需」段落。
3. §2 `updateModelValue`：被拒时 `return false`（放行路径返回 `true`）。
4. §4.2 / §4.3：`comboValue` setter 被拒后回写回显（意见 2）；`setRange` 被拒返回 `false`。
5. §3.3 / §3.4 / §3.5：补一句「十年箭头格绑定 `:disabled="prevDecadeDisabled || null"` / `:disabled="nextDecadeDisabled || null"`」，与点击守卫并列。
6. 边界清单：手输两行的预期行为改为「拒绝且输入框回显复位为当前 `model`」。
7. 验证计划：
   - 手输越界后断言 `<input>.value` 等于 `model` 格式化值（失焦后仍成立）；
   - 视觉区分度补浅色主题（原只有暗色）：`muted` / `disabled` / `selected+disabled`；
   - `date-range-picker` 补「已有越界 `model` 时选中格保留主色背景」。

## 决策记录变更（待回写 `02-design.md` 头部）

- [已决·更新] 禁用态样式：`--mu-text-color-muted` + `--mu-bg-disabled` + `pointer-events: none` — 与 `button.scss` 的 `[disabled]` 一致；`muted` 与 `disabled` 文字同色，靠 12% 底色区分。
- [已决·更新] 手输越界值被拒后回写输入框回显 — 原暂缓撤销；失配会持续到下次 `model` 变更，显示值与提交值不一致。
- [已决·新增] `selected + disabled` 保留选中背景、文字置灰、不可点 — 三个 picker 统一。
- [暂缓·新增] `date-range-picker` 的 `[in-range][disabled]` 不置灰 — 仅外部传入或动态收紧可构造；后果为视觉不一致。

## 实施后提醒（非本阶段范围）

`min` / `max` 生效后，以下位置仍写「已声明，当前版本未生效」，须经用户确认后同步：

- `skills/mussel-ui/references/components/data.md:123-124`、`form.md:354-355`、`form.md:381-382`
- `docs/quick-reference_components.md:1148-1149`、`1179-1180`、`1678-1679`
- `docs-site/components/calendar.md:27`、`:51`；`date-input.md:75-77`、`:105`；`date-range-input.md:70`

---

## 复核 1（范围：仅本轮变更，级别 standard）

结论：**无准入问题**，可以进入实施。

- 意见 1 / 3 及箭头 `:disabled`、边界清单、验证计划补充：均已按报告落地。
- 意见 2 改为 `blur` / `enter` 时经 `combo-wrapper.vue` 的 `syncInput()` 复位，与报告建议的「setter 内立即复位」不同，判定更优：`v-model` 每个 `input` 事件都进 setter，立即复位会打断逐键输入。已核对 `input.js` 的 `inputEvents` 会发 `blur`（keyCode 13 发 `enter`），`combo-wrapper.vue` 的 `defineEmits` 含 `...inputEmits`，`@blur` / `@enter` 可直接绑定。
- `syncInput()` 写 `model.value ?? ''`：`comboValue` 在空值时为 `''` / `null`，复位结果一致；传入自定义 slot 时 `inputRef` 为空，方法空转，不影响其他复用方。
- 选中 + 禁用的层叠已核对：`week-picker` 的 `[row-selected]`（0,3,0）底色压过 `[disabled]`（0,2,0），`[row-selected][disabled]`（0,4,0）只改文字色，与 `date-grid.scss` 的 `&[selected][disabled]` 表现一致。
- 措辞（不构成问题）：改动清单 `date-grid.scss` 行写「末尾新增」，§5 实际位置是 `.mu-date-cell` 块内末尾；实施时以 §5 为准。
