<template>
  <div class="mu-quarter-picker">
    <decade-year-panel
      :start-year="startYear"
      :chosen-year="chosenYear"
      :current-year="current.year"
      :years="years"
      :bounds="bounds"
      @prev-decade="setStartYear(startYear - 10)"
      @next-decade="setStartYear(startYear + 10)"
      @year-click="onYearCellClick" />
    <div class="mu-date-grid mu-quarter-picker__quarters">
      <div class="mu-quarter-picker__title">
        {{ $t('Datetime.QUARTER') }}
      </div>
      <div
        v-for="(label, q) in quarters" :key="q"
        :muted="!isActiveDecade || null"
        :present="q === currentQuarter || null"
        :selected="q === selectedQuarter || null"
        :disabled="(isActiveDecade && isQuarterOutOfRange({ year: chosenYear, quarter: q }, bounds)) || null"
        class="mu-date-cell"
        @click="onQuarterCellClick(q)">
        {{ label }}
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  import { t as $t } from '@/langs'
  import { toQuarterObject, quarterEquals } from '@/utils/date'
  import {
    normalizeQuarterBounds,
    isQuarterOutOfRange
  } from './date-bounds'
  import { useDecadePicker } from './use-decade-picker'

  import DecadeYearPanel from './decade-year-panel.vue'

  defineOptions({ name: 'MusselQuarterPicker' })

  const emit = defineEmits(['quarterCellClick'])
  const model = defineModel({ type: Date, default: null })
  const props = defineProps({ min: [Date, String], max: [Date, String] })

  const quarters = $t('Datetime.QUARTERS_SHORT')

  const today = new Date()
  const current = { year: today.getFullYear(), quarter: Math.floor(today.getMonth() / 3) }
  const bounds = computed(() => normalizeQuarterBounds(props.min, props.max))
  const selected = computed(() => toQuarterObject(model.value))

  const {
    startYear,
    chosenYear,
    years,
    isActiveDecade,
    setStartYear,
    onYearCellClick
  } = useDecadePicker(model, toQuarterObject, current.year)

  const currentQuarter = computed(() =>
    isActiveDecade.value && chosenYear.value === current.year && current.quarter
  )

  const selectedQuarter = computed(() =>
    isActiveDecade.value && chosenYear.value === selected.value?.year && selected.value?.quarter
  )

  function onQuarterCellClick (quarter) {
    if (!isActiveDecade.value) return

    const year = chosenYear.value

    if (isQuarterOutOfRange({ year, quarter }, bounds.value)) return

    if (!quarterEquals({ year, quarter }, selected.value)) {
      model.value = new Date(year, quarter * 3)
    }

    emit('quarterCellClick', year, quarter)
  }

  defineExpose({ startYear })
</script>

<style>
  .mu-quarter-picker {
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

  .mu-quarter-picker__quarters {
    grid-area: 1 / 3;
    grid-template-rows: repeat(6, 1fr);
  }

  .mu-quarter-picker__title {
    display: flex;
    grid-column: 1 / -1;
    align-items: center;
    justify-content: center;

    font-size: var(--mu-font-size-small);
    font-weight: 600;
    color: var(--mu-text-color-soft);
  }
</style>
