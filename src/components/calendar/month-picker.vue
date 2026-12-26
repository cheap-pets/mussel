<template>
  <div class="mu-month-picker">
    <decade-year-panel
      :start-year="startYear"
      :chosen-year="chosenYear"
      :current-year="current.year"
      :years="years"
      :bounds="bounds"
      @prev-decade="setStartYear(startYear - 10)"
      @next-decade="setStartYear(startYear + 10)"
      @year-click="onYearCellClick" />
    <div class="mu-date-grid mu-month-picker__months">
      <div
        v-for="(label, m) in months" :key="m"
        :muted="!isActiveDecade || null"
        :present="m === currentMonth || null"
        :selected="m === selectedMonth || null"
        :disabled="(isActiveDecade && isMonthOutOfRange({ year: chosenYear, month: m }, bounds)) || null"
        class="mu-date-cell"
        @click="onMonthCellClick(m)">
        {{ label }}
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  import { t as $t } from '@/langs'
  import { monthEquals, toDateObject } from '@/utils/date'
  import {
    normalizeBounds,
    isMonthOutOfRange
  } from './date-bounds'
  import { useDecadePicker } from './use-decade-picker'

  import DecadeYearPanel from './decade-year-panel.vue'

  defineOptions({ name: 'MusselMonthPicker' })

  const emit = defineEmits(['monthCellClick'])
  const model = defineModel({ type: Date, default: null })
  const props = defineProps({ min: [Date, String], max: [Date, String] })

  const today = new Date()
  const current = { year: today.getFullYear(), month: today.getMonth() }
  const bounds = computed(() => normalizeBounds(props.min, props.max))
  const selected = computed(() => toDateObject(model.value))
  const months = $t('Datetime.MONTHS_SHORT')

  const {
    startYear,
    chosenYear,
    years,
    isActiveDecade,
    setStartYear,
    onYearCellClick
  } = useDecadePicker(model, toDateObject, current.year)

  const currentMonth = computed(() =>
    isActiveDecade.value && chosenYear.value === current.year && current.month
  )

  const selectedMonth = computed(() =>
    isActiveDecade.value && chosenYear.value === selected.value?.year && selected.value?.month
  )

  function onMonthCellClick (month) {
    if (!isActiveDecade.value) return

    const year = chosenYear.value

    if (isMonthOutOfRange({ year, month }, bounds.value)) return

    if (!monthEquals({ year, month }, selected.value)) {
      model.value = new Date(year, month)
    }

    emit('monthCellClick', year, month)
  }

  defineExpose({ startYear })
</script>

<style>
  .mu-month-picker {
    display: grid;
    grid-template-columns: 1fr 1px 1fr;
    column-gap: var(--mu-half-spacing);

    &::before {
      content: '';
      grid-area: 1 / 2;
      background-color: var(--mu-border-color-soft);
    }

    & > .mu-decade-year-panel {
      grid-area: 1 / 1;
    }
  }

  .mu-month-picker__months {
    grid-area: 1 / 3;
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(6, 1fr);
  }
</style>
