<template>
  <div class="mu-quarter-picker gap-half">
    <div class="mu-date-grid flex-3">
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
    isYearOutOfRange,
    isQuarterOutOfRange
  } from './date-bounds'
  import { useDecadePicker } from './use-decade-picker'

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

  const prevDecadeDisabled = computed(() =>
    bounds.value.min != null && startYear.value <= bounds.value.min.year
  )

  const nextDecadeDisabled = computed(() =>
    bounds.value.max != null && startYear.value + 10 > bounds.value.max.year
  )

  const currentQuarter = computed(() =>
    isActiveDecade.value && chosenYear.value === current.year && current.quarter
  )

  const selectedQuarter = computed(() =>
    isActiveDecade.value && chosenYear.value === selected.value?.year && selected.value?.quarter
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
    display: flex;
    flex-direction: column;

    & > .mu-date-grid {
      grid-template-columns: repeat(4, 1fr);
    }

    & > .mu-date-grid:last-child {
      grid-template-columns: repeat(4, 1fr);
    }
  }
</style>
