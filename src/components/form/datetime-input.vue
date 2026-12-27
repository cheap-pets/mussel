<template>
  <combo-wrapper
    ref="wrapper"
    v-bind="omitEditable($attrs)"
    v-model="comboValue"
    class="mu-datetime-input"
    dropdown-icon="calendar"
    :dropdown-class="['mu-datetime-dropdown', dropdownClass]"
    :dropdown-style="{ '--mu-datetime-input_time-cols': columns.length }"
    :editable="false"
    @dropdown:show="onDropdownShow">
    <template #dropdown>
      <div class="mu-date-dropdown__header p-half radius-control bg-strong">
        <mu-button
          size="small"
          button-style="text"
          :active="isMonthView"
          @click="toggleMonthView">
          {{ caption }}
          <mu-icon icon="dropdownExpand" :expanded="isMonthView || null" />
        </mu-button>
        <template v-if="!isMonthView">
          <mu-icon-button
            class="ml-auto"
            icon="chevronUp"
            size="small"
            button-style="text"
            :disabled="prevMonthDisabled"
            @click="goPrevMonth" />
          <mu-icon-button
            icon="chevronDown"
            size="small"
            button-style="text"
            :disabled="nextMonthDisabled"
            @click="goNextMonth" />
        </template>
        <mu-button
          :class="isMonthView && 'ml-auto'"
          :caption="$t('Datetime.TODAY')"
          size="small"
          button-style="text"
          :disabled="todayDisabled"
          @click="goToday" />
      </div>
      <month-picker
        v-if="isMonthView"
        ref="monthPanel"
        v-model="monthProxy"
        :min="min"
        :max="max"
        @month-cell-click="closeMonthView" />
      <date-picker
        v-else
        v-model="dateProxy"
        :year="displayYear"
        :month="displayMonth"
        :week-starts-on="weekStartsOn"
        :min="min"
        :max="max" />
      <time-picker
        ref="picker"
        v-model="draftTime"
        :rows="7"
        :minute-step="minuteStep"
        :second-step="secondStep" />
      <div class="mu-datetime-input__footer">
        <div class="mu-datetime-input__preview" :muted="!preview || null">
          {{ preview || $t('Datetime.NO_DATE') }}
        </div>
        <mu-button
          :caption="$t('Button.OK')"
          color="primary"
          size="small"
          :disabled="confirmDisabled"
          @click="confirm" />
      </div>
    </template>
  </combo-wrapper>
</template>

<script setup>
  import { ref, shallowRef, reactive, computed, watch, toRef } from 'vue'

  import { t as $t } from '@/langs'
  import { omitEditable } from './input'
  import { useFieldModel } from './validation'
  import { dateProps, timeStepProp } from '../calendar/constants'
  import { isValueOutOfRange } from '../calendar/date-bounds'
  import { useDateCore } from '../calendar/date-core'
  import { buildTimeColumns, toTimeFormat, snapTime } from '../calendar/time-options'

  import {
    toDate,
    toDateObject,
    toDateString,
    toTimeObject
  } from '@/utils/date'

  import ComboWrapper from './combo-wrapper.vue'
  import DatePicker from '../calendar/date-picker.vue'
  import MonthPicker from '../calendar/month-picker.vue'
  import TimePicker from '../calendar/time-picker.vue'

  defineOptions({ name: 'MusselDatetimeInput', inheritAttrs: false })

  const props = defineProps({
    ...dateProps,
    valueFormat: {
      type: String,
      default: 'yyyy-MM-dd HH:mm:ss'
    },
    format: {
      type: String,
      default: null
    },
    minuteStep: timeStepProp,
    secondStep: timeStepProp,
    dropdownClass: null
  })

  const rawModel = defineModel({ type: [Date, String] })
  const model = useFieldModel(rawModel).modelProxy

  const wrapper = shallowRef()
  const picker = shallowRef()
  const monthPanel = shallowRef()

  // 面板草稿：日期游标（零点 Date）与时间串，点「确定」时才合并提交。
  const draftDate = shallowRef(null)
  const draftTime = ref('00:00:00')

  // 本地日期 / 日期时间串解析，规避 new Date('yyyy-MM-dd') 的 UTC 偏移
  // 与 Safari 对空格分隔非 ISO 串的兼容问题；其余格式回退 toDate。
  const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/

  const columns = computed(() => buildTimeColumns(props))

  const displayFormat = computed(() =>
    props.format || `yyyy-MM-dd ${toTimeFormat(columns.value)}`
  )

  // 核心状态挂在草稿日期上；valueType 恒为 date，时间由草稿时间提供。
  const core = useDateCore(draftDate, reactive({
    valueType: 'date',
    min: toRef(props, 'min'),
    max: toRef(props, 'max')
  }))

  const {
    todayObj,
    monthProxy,
    modelProxy: dateProxy,
    displayYear,
    displayMonth,
    prevMonthDisabled,
    nextMonthDisabled,
    goPrevMonth,
    goNextMonth
  } = core

  const view = ref('date')
  const isMonthView = computed(() => view.value === 'month')

  const caption = computed(() => {
    if (!isMonthView.value) {
      return $t('Datetime.YEAR_AND_MONTH', displayYear.value, $t('Datetime.MONTHS_SHORT')[displayMonth.value])
    }

    const startYear = monthPanel.value?.startYear

    return startYear != null ? `${startYear} ~ ${startYear + 9}` : ''
  })

  const todayDisabled = computed(() => isValueOutOfRange(todayObj, 'date', props))

  const confirmDisabled = computed(() =>
    !draftDate.value || isValueOutOfRange(toDateObject(draftDate.value), 'date', props)
  )

  const preview = computed(() => {
    const value = mergeDateTime(draftDate.value, draftTime.value)

    return value ? toDateString(value, displayFormat.value) : ''
  })

  const comboValue = computed({
    // 经 parseInputDate 转本地 Date 再格式化，避免纯日期串回显偏移。
    get: () => toDateString(parseInputDate(rawModel.value), displayFormat.value),
    set: v => { if (v == null) model.value = null }
  })

  function parseInputDate (value) {
    if (typeof value === 'string') {
      const matched = DATETIME_PATTERN.exec(value.trim())

      if (matched) {
        const [, y, m, d, h, mi, s] = matched

        return new Date(+y, +m - 1, +d, +(h || 0), +(mi || 0), +(s || 0))
      }
    }

    return toDate(value)
  }

  // 合并日期与时间串为本地 Date（隐藏列由 snapTime 补 0）。
  function mergeDateTime (date, timeStr) {
    if (!date) return null

    const time = toTimeObject(timeStr) || { hour: 0, minute: 0, second: 0 }

    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.hour,
      time.minute,
      time.second
    )
  }

  function combine (date, timeStr) {
    const value = mergeDateTime(date, timeStr)

    if (!value) return null

    return props.valueType === 'string'
      ? toDateString(value, props.valueFormat)
      : value
  }

  function reset () {
    const d = parseInputDate(rawModel.value)

    draftDate.value = d ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : null
    draftTime.value = snapTime(
      d ? toTimeObject(d) : { hour: 0, minute: 0, second: 0 },
      columns.value
    )
  }

  // 展开时从 model 重建草稿，并补定位时间轮（收起期间外部改值后轮位停在旧值）。
  function onDropdownShow () {
    view.value = 'date'
    reset()
    picker.value?.updatePosition()
  }

  function confirm () {
    if (confirmDisabled.value) return

    model.value = combine(draftDate.value, draftTime.value)
    wrapper.value.collapse()
  }

  function goToday () {
    if (todayDisabled.value) return

    const { year: y, month: m, date } = todayObj

    core.updateModelValue(new Date(y, m, date))
    core.setDisplayMonth({ year: y, month: m })
  }

  function toggleMonthView () {
    view.value = isMonthView.value ? 'date' : 'month'
  }

  function closeMonthView () {
    view.value = 'date'
  }

  watch(rawModel, reset)
</script>

<style>
  /* 左日期右时间并排面板：行 1 顶栏 32px 贯通，行 2 内容 196px（7 × 28px），行 3 底栏 24px。
     时间列宽 52px / 列，宽随列数变化：3 列 428px、2 列 376px、1 列 324px。 */
  .mu-datetime-dropdown {
    display: grid;
    grid-template-columns: 260px calc(52px * var(--mu-datetime-input_time-cols, 3));
    grid-template-rows: 32px 196px 24px;
    gap: var(--mu-half-spacing);

    width: max-content;

    & > .mu-date-dropdown__header {
      grid-area: 1 / 1;
    }

    & > .mu-date-picker,
    & > .mu-month-picker {
      grid-area: 2 / 1;
    }

    /* 7 行（星期头 + 固定 6 个日期行）以 28px 行距与右侧 7 行时间轮逐行居中对齐：
       上下各补 2px，行高 24px + 行距 4px。 */
    & > .mu-date-picker {
      --mu-date-picker_head-height: 24px;

      gap: var(--mu-half-spacing);
      padding-block: calc(var(--mu-half-spacing) / 2);
    }

    /* 时间轮自身不占格，表头与滚轮区分别落入行 1 / 行 2 的列 2，与左侧严格齐平。 */
    & > .mu-time-picker {
      --mu-time-picker_cell-height: 28px;

      display: contents;
      min-width: 0;
      max-width: none;
      background: none;
    }

    & > .mu-time-picker .mu-time-picker__header {
      grid-area: 1 / 2;
    }

    & > .mu-time-picker .mu-time-picker__body {
      grid-area: 2 / 2;
      align-self: center;
    }

    & > .mu-datetime-input__footer {
      grid-column: 1 / -1;
    }
  }

  .mu-datetime-input__footer {
    display: flex;
    gap: calc(var(--mu-base-spacing) * 1.5);
    align-items: center;
    justify-content: flex-end;

    & > .mu-datetime-input__preview {
      overflow: hidden;
      min-width: 0;

      font-size: var(--mu-font-size-small);
      text-overflow: ellipsis;
      white-space: nowrap;

      &[muted] {
        color: var(--mu-text-color-soft);
      }
    }

    & > .mu-button {
      flex: none;
    }
  }
</style>
