<template>
  <combo-wrapper
    ref="wrapper"
    v-bind="omitEditable($attrs)"
    v-model="comboValue"
    class="mu-date-range-input"
    dropdown-icon="calendar"
    :dropdown-class="['mu-date-dropdown', dropdownClass]"
    :editable="false"
    @dropdown:show="syncCursor">
    <template #dropdown>
      <div class="mu-date-dropdown__header p-half radius-control bg-strong">
        <div class="px-1x">
          {{ caption }}
        </div>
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
        <mu-button
          :caption="$t('Datetime.TODAY')"
          size="small"
          button-style="text"
          :disabled="todayDisabled"
          @click="goToday" />
      </div>
      <date-range-picker
        ref="panel"
        v-model="rangeProxy"
        :year="displayYear"
        :month="displayMonth"
        :week-starts-on="weekStartsOn"
        :min="min"
        :max="max" />
    </template>
  </combo-wrapper>
</template>

<script setup>
  import { ref, shallowRef, computed, watch } from 'vue'

  import { t as $t } from '@/langs'
  import { omitEditable } from './input'
  import { useFieldModel } from '../form/validation'
  import { DEFAULT_FORMAT, dateProps } from '../calendar/constants'
  import {
    dayKey,
    normalizeBounds,
    isDateOutOfRange,
    isPrevMonthDisabled,
    isNextMonthDisabled,
    clampDate
  } from '../calendar/date-bounds'
  import {
    toDate,
    toDateObject,
    toDateString,
    getPrevMonth,
    getNextMonth
  } from '@/utils/date'

  import ComboWrapper from './combo-wrapper.vue'
  import DateRangePicker from '../calendar/date-range-picker.vue'

  defineOptions({ name: 'MusselDateRangeInput', inheritAttrs: false })

  const props = defineProps({
    ...dateProps,
    format: {
      type: String,
      default: null
    },
    dropdownClass: null
  })

  const displayFormat = computed(() =>
    props.format || DEFAULT_FORMAT.date
  )

  // model 为 { startDate, endDate }，两侧类型由 valueType 决定，两侧皆空时为 null。
  const rawModel = defineModel({ type: Object, default: null })
  const model = useFieldModel(rawModel).modelProxy

  const todayObj = toDateObject(new Date())
  const bounds = computed(() => normalizeBounds(props.min, props.max))
  const initCursor = anchorDate()
  const displayYear = ref(initCursor.year)
  const displayMonth = ref(initCursor.month)

  const wrapper = shallowRef()
  const panel = shallowRef()

  const todayDisabled = computed(() => isDateOutOfRange(todayObj, bounds.value))

  const prevMonthDisabled = computed(() =>
    isPrevMonthDisabled(displayYear.value, displayMonth.value, bounds.value)
  )

  const nextMonthDisabled = computed(() =>
    isNextMonthDisabled(displayYear.value, displayMonth.value, bounds.value)
  )

  const rangeProxy = computed({
    get: () => ({
      startDate: toDate(model.value?.startDate),
      endDate: toDate(model.value?.endDate)
    }),
    set: v => setRange(toDateObject(v.startDate), toDateObject(v.endDate))
  })

  const comboValue = computed({
    get () {
      const { startDate, endDate } = rangeProxy.value

      if (!startDate && !endDate) return ''

      return toDateString(startDate, displayFormat.value) +
        ' ~ ' +
        (endDate ? toDateString(endDate, displayFormat.value) : '')
    },
    set (v) {
      if (v == null) model.value = null
    }
  })

  const caption = computed(() =>
    $t('Datetime.YEAR_AND_MONTH', displayYear.value, $t('Datetime.MONTHS_SHORT')[displayMonth.value])
  )

  function isChangedOutOfRange (nextObj, prevObj) {
    if (!nextObj) return false
    if (prevObj && dayKey(nextObj) === dayKey(prevObj)) return false

    return isDateOutOfRange(nextObj, bounds.value)
  }

  function setRange (startDate, endDate) {
    // 仅拦截新增或变更后越界的一侧，避免外部已传越界端点时误拦另一侧选择。
    if (startDate || endDate) {
      const prevStart = toDateObject(model.value?.startDate)
      const prevEnd = toDateObject(model.value?.endDate)

      if (isChangedOutOfRange(startDate, prevStart) || isChangedOutOfRange(endDate, prevEnd)) {
        return
      }
    }

    const toValue = obj => {
      if (!obj) return null

      const date = new Date(obj.year, obj.month, obj.date)

      return props.valueType === 'string'
        ? toDateString(date, props.valueFormat)
        : date
    }

    const next = {
      startDate: toValue(startDate),
      endDate: toValue(endDate)
    }

    model.value = next.startDate || next.endDate ? next : null
  }

  function setDisplayMonth (dateObj) {
    if (dateObj) {
      displayYear.value = dateObj.year
      displayMonth.value = dateObj.month
    }
  }

  // 面板显示游标跟随开始日期（缺省时结束日期，再缺省时按 [min, max] 钳位今天）。
  function anchorDate () {
    return toDateObject(model.value?.startDate) ||
      toDateObject(model.value?.endDate) ||
      clampDate(todayObj, bounds.value)
  }

  function syncCursor () {
    setDisplayMonth(anchorDate())
  }

  function goPrevMonth () {
    if (prevMonthDisabled.value) return

    setDisplayMonth(getPrevMonth(displayYear.value, displayMonth.value))
  }

  function goNextMonth () {
    if (nextMonthDisabled.value) return

    setDisplayMonth(getNextMonth(displayYear.value, displayMonth.value))
  }

  // 「今日」跳回当月，并按面板的区间点击规则选中今天。
  function goToday () {
    if (todayDisabled.value) return

    syncCursor()
    panel.value?.selectDate(new Date(todayObj.year, todayObj.month, todayObj.date))
  }

  // 仅在开始日期变化时跟随游标，选结束日期不打断用户当前的浏览位置。
  watch(() => model.value?.startDate, syncCursor)
</script>
