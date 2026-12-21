import { ref, computed, watchEffect } from 'vue'

import {
  toDate,
  dateEquals,
  toDateObject,
  toDateString,
  getPrevMonth,
  getNextMonth
} from '@/utils/date'

import {
  normalizeBounds,
  isValueOutOfRange,
  isPrevMonthDisabled,
  isNextMonthDisabled,
  clampDate
} from './date-bounds'

/**
 * 日期选择的核心状态：日期 / 月份面板共享的显示游标与模型读写。
 *
 * - 维护 displayYear / displayMonth（日期/月份游标）与 displayQuarter
 *   （季度游标，仅作为状态容器，同步逻辑见 quarter-picker.js）；
 * - 暴露 modelProxy（内层 picker 始终拿到 Date）与 monthProxy（月份面板）；
 * - 仅同步月份游标。季度游标的 watchEffect 收拢在 quarter-picker.js，
 *   使纯日期场景（calendar.vue）完全不承担季度开销。
 *
 * @param {import('vue').Ref<Date|string|null>} model
 * @param {object} props - 需包含 valueType / valueFormat，可选 type / weekStartsOn / min / max。
 */
export function useDateCore (model, props) {
  const todayObj = toDateObject(new Date())
  const displayYear = ref(todayObj.year)
  const displayMonth = ref(todayObj.month)
  const displayQuarter = ref(Math.floor(todayObj.month / 3))

  const bounds = computed(() => normalizeBounds(props.min, props.max))
  const selected = computed(() => toDateObject(model.value))

  const prevMonthDisabled = computed(() =>
    isPrevMonthDisabled(displayYear.value, displayMonth.value, bounds.value)
  )

  const nextMonthDisabled = computed(() =>
    isNextMonthDisabled(displayYear.value, displayMonth.value, bounds.value)
  )

  // 内层 picker 永远拿到 Date。
  const modelProxy = computed({
    get: () => toDate(model.value),
    set: v => updateModelValue(v)
  })

  // month-picker 的 modelProxy：选中后回写显示游标。
  const monthProxy = computed({
    get: () => model.value == null
      ? null
      : new Date(displayYear.value, displayMonth.value),
    set: v => setDisplayMonth(toDateObject(v))
  })

  function setDisplayMonth (dateObj) {
    if (dateObj) {
      displayYear.value = dateObj.year
      displayMonth.value = dateObj.month
    }
  }

  function setDisplayQuarter (quarterObj) {
    if (quarterObj) {
      displayYear.value = quarterObj.year
      displayQuarter.value = quarterObj.quarter
    }
  }

  function goPrevMonth () {
    if (prevMonthDisabled.value) return

    setDisplayMonth(getPrevMonth(displayYear.value, displayMonth.value))
  }

  function goNextMonth () {
    if (nextMonthDisabled.value) return

    setDisplayMonth(getNextMonth(displayYear.value, displayMonth.value))
  }

  function updateModelValue (value) {
    value = toDateObject(value)

    if (value && isValueOutOfRange(value, props.type || 'date', props)) return
    if (dateEquals(value, model.value)) return

    model.value = !value
      ? null
      : props.valueType === 'string'
        ? toDateString(value, props.valueFormat)
        : new Date(value.year, value.month, value.date ?? 1)
  }

  // model 变化时同步月份游标；未选中时钳位至 [min, max]。
  watchEffect(() => setDisplayMonth(selected.value || clampDate(todayObj, bounds.value)))

  return {
    todayObj,
    bounds,
    selected,
    modelProxy,
    monthProxy,
    displayYear,
    displayMonth,
    displayQuarter,
    prevMonthDisabled,
    nextMonthDisabled,
    setDisplayMonth,
    setDisplayQuarter,
    goPrevMonth,
    goNextMonth,
    updateModelValue
  }
}
