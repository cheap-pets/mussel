<template>
  <combo-wrapper
    ref="wrapper"
    v-bind="omitEditable($attrs)"
    v-model="comboValue"
    class="mu-date-input"
    dropdown-icon="calendar"
    :dropdown-class="['mu-date-dropdown', dropdownClass]"
    :editable="false"
    @dropdown:show="view = type">
    <template #dropdown>
      <div class="mu-date-dropdown__header p-half radius-control bg-strong">
        <div v-if="!isGridViewType" class="px-1x">
          {{ caption }}
        </div>
        <mu-button
          v-else
          size="small"
          button-style="text"
          :active="!isGridView"
          @click="toggleMonthView">
          {{ caption }}
          <mu-icon icon="dropdownExpand" :expanded="!isGridView || null" />
        </mu-button>
        <template v-if="isGridView">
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
          :class="!isGridView && 'ml-auto'"
          :caption="presentCaption"
          size="small"
          button-style="text"
          :disabled="presentDisabled"
          @click="goPresent" />
      </div>
      <year-picker
        v-if="view === 'year'"
        ref="yearPanel"
        v-model="modelProxy"
        :min="min"
        :max="max"
        @year-cell-click="wrapper.collapse()" />
      <month-picker
        v-else-if="view === 'month'"
        ref="monthPanel"
        v-model="monthProxy"
        :min="min"
        :max="max"
        @month-cell-click="selectMonth" />
      <quarter-picker
        v-else-if="view === 'quarter'"
        ref="quarterPanel"
        v-model="quarterProxy"
        :min="min"
        :max="max"
        @quarter-cell-click="selectQuarter" />
      <date-picker
        v-else-if="type === 'date'"
        v-model="modelProxy"
        :year="displayYear"
        :month="displayMonth"
        :week-starts-on="weekStartsOn"
        :min="min"
        :max="max"
        @date-cell-click="wrapper.collapse()" />
      <week-picker
        v-else
        v-model="modelProxy"
        :year="displayYear"
        :month="displayMonth"
        :week-starts-on="weekStartsOn"
        :min="min"
        :max="max"
        @date-cell-click="wrapper.collapse()" />
    </template>
  </combo-wrapper>
</template>

<script setup>
  import { ref, shallowRef, computed } from 'vue'

  import { t as $t } from '@/langs'
  import { omitEditable } from './input'
  import { useFieldModel } from '../form/validation'
  import { DEFAULT_FORMAT, dateProps } from '../calendar/constants'
  import { isValueOutOfRange } from '../calendar/date-bounds'
  import { useDateCore } from '../calendar/date-core'
  import { useQuarterPicker } from '../calendar/use-quarter-picker'

  import {
    toDateString,
    toQuarterObject,
    toQuarterString,
    toWeekObject,
    toWeekString,
    monthEquals,
    quarterEquals
  } from '@/utils/date'

  import ComboWrapper from './combo-wrapper.vue'
  import YearPicker from '../calendar/year-picker.vue'
  import QuarterPicker from '../calendar/quarter-picker.vue'
  import MonthPicker from '../calendar/month-picker.vue'
  import WeekPicker from '../calendar/week-picker.vue'
  import DatePicker from '../calendar/date-picker.vue'

  defineOptions({ name: 'MusselDateInput', inheritAttrs: false })

  const props = defineProps({
    ...dateProps,
    format: {
      type: String,
      default: null
    },
    type: {
      type: String,
      default: 'date',
      validator: v => ['date', 'week', 'month', 'quarter', 'year'].includes(v)
    },
    dropdownClass: null
  })

  const displayFormat = computed(() =>
    props.format || DEFAULT_FORMAT[props.type]
  )

  const rawModel = defineModel({ type: [Date, String] })
  const model = useFieldModel(rawModel).modelProxy

  const core = useDateCore(model, props)
  const quarterProxy = useQuarterPicker(model, core).quarterProxy

  const {
    todayObj,
    selected,
    monthProxy,
    modelProxy,
    displayYear,
    displayMonth,
    displayQuarter,
    prevMonthDisabled,
    nextMonthDisabled,
    goPrevMonth,
    goNextMonth,
    setDisplayMonth,
    setDisplayQuarter,
    updateModelValue
  } = core

  const wrapper = shallowRef()
  const yearPanel = shallowRef()
  const monthPanel = shallowRef()
  const quarterPanel = shallowRef()

  // 当前面板视图：未指定时回退到与 type 一致的网格视图（date/week）。
  const view = ref(props.type)

  // date / week 均走月份网格视图，共用同一套月份导航与「本日/本周」入口。
  const isGridViewType = computed(() => ['week', 'date'].includes(props.type))
  const isGridView = computed(() => ['week', 'date'].includes(view.value))

  const comboValue = computed({
    get: () => props.type === 'quarter'
      ? formatQuarter(model.value)
      : props.type === 'week'
        ? formatWeek(model.value)
        : toDateString(model.value, displayFormat.value),
    set: v => { if (v == null) updateModelValue(null) }
  })

  const startYear = computed(() => {
    switch (view.value) {
      case 'year':
        return yearPanel.value?.startYear
      case 'month':
        return monthPanel.value?.startYear
      case 'quarter':
        return quarterPanel.value?.startYear
      default:
        return null
    }
  })

  const caption = computed(() =>
    isGridView.value
      ? $t('Datetime.YEAR_AND_MONTH', displayYear.value, $t('Datetime.MONTHS_SHORT')[displayMonth.value])
      : `${startYear.value} ~ ${startYear.value + 9}`)

  const presentDisabled = computed(() =>
    isValueOutOfRange(todayObj, view.value, props)
  )

  const presentCaption = computed(() => $t(
    view.value === 'date'
      ? 'Datetime.TODAY'
      : view.value === 'week'
        ? 'Datetime.THIS_WEEK'
        : view.value === 'month'
          ? 'Datetime.THIS_MONTH'
          : view.value === 'quarter'
            ? 'Datetime.THIS_QUARTER'
            : 'Datetime.THIS_YEAR'
  ))

  function toggleMonthView () {
    view.value = isGridView.value ? 'month' : props.type
  }

  function formatQuarter (value) {
    const obj = toQuarterObject(value)

    return obj && toQuarterString(obj.year, obj.quarter, displayFormat.value)
  }

  function formatWeek (value) {
    const obj = toWeekObject(value)

    return obj && toWeekString(
      obj.year,
      obj.week,
      displayFormat.value,
      { date: obj.date, weekStartsOn: props.weekStartsOn }
    )
  }

  function goPresent () {
    if (presentDisabled.value) return

    const { year: y, month: m } = todayObj

    switch (view.value) {
      case 'date':
      case 'week':
        updateModelValue(new Date(y, m, todayObj.date))
        setDisplayMonth({ year: y, month: m })
        wrapper.value.collapse()
        break
      case 'month':
        setDisplayMonth({ year: y, month: m })
        selectMonth()
        break
      case 'quarter':
        setDisplayQuarter({ year: y, quarter: Math.floor(m / 3) })
        selectQuarter()
        break
      case 'year':
        updateModelValue(new Date(y, 0, 1))
        wrapper.value.collapse()
        break
    }
  }

  function selectMonth () {
    if (props.type === 'month') {
      const year = displayYear.value
      const month = displayMonth.value

      if (!monthEquals({ year, month }, selected.value)) {
        updateModelValue(new Date(year, month))
      }

      wrapper.value.collapse()
    } else {
      view.value = props.type
    }
  }

  function selectQuarter () {
    const year = displayYear.value
    const quarter = displayQuarter.value

    if (!quarterEquals({ year, quarter }, selected.value)) {
      updateModelValue(new Date(year, quarter * 3))
    }

    wrapper.value.collapse()
  }
</script>
