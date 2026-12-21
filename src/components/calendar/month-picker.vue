<template>
  <div class="mu-month-picker gap-half">
    <div class="mu-date-grid flex-1">
      <div
        class="mu-date-cell"
        :disabled="prevDecadeDisabled || null"
        @click="goPrevDecade">
        <mu-icon icon="chevronLeft" />
      </div>
      <div
        v-for="y in years" :key="y"
        :present="y === current.year || null"
        :selected="y === chosenYear || null"
        :disabled="isYearOutOfRange(y, bounds) || null"
        class="mu-date-cell"
        @click="onYearClick(y)">
        {{ y }}
      </div>
      <div
        class="mu-date-cell"
        :disabled="nextDecadeDisabled || null"
        @click="goNextDecade">
        <mu-icon icon="chevronRight" />
      </div>
    </div>
    <div class="flex-divider flex-divider--pill" />
    <div class="mu-date-grid flex-1">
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
    isYearOutOfRange,
    isMonthOutOfRange
  } from './date-bounds'
  import { useDecadePicker } from './use-decade-picker'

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

  const prevDecadeDisabled = computed(() =>
    bounds.value.min != null && startYear.value <= bounds.value.min.year
  )

  const nextDecadeDisabled = computed(() =>
    bounds.value.max != null && startYear.value + 10 > bounds.value.max.year
  )

  const currentMonth = computed(() =>
    isActiveDecade.value && chosenYear.value === current.year && current.month
  )

  const selectedMonth = computed(() =>
    isActiveDecade.value && chosenYear.value === selected.value?.year && selected.value?.month
  )

  function goPrevDecade () {
    if (prevDecadeDisabled.value) return

    setStartYear(startYear.value - 10)
  }

  function goNextDecade () {
    if (nextDecadeDisabled.value) return

    setStartYear(startYear.value + 10)
  }

  function onYearClick (year) {
    if (isYearOutOfRange(year, bounds.value)) return

    onYearCellClick(year)
  }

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
    display: flex;
    flex-direction: column;

    & > .mu-date-grid {
      grid-template-columns: repeat(6, 1fr);
    }
  }
</style>
