<template>
  <div class="mu-year-picker mu-date-grid">
    <div
      class="mu-date-cell"
      :disabled="prevDecadeDisabled || null"
      @click="goPrevDecade">
      <mu-icon icon="chevronLeft" />
    </div>
    <div
      v-for="y in years"
      :key="y"
      :present="y === currentYear || null"
      :selected="y === selected || null"
      :disabled="isYearOutOfRange(y, bounds) || null"
      class="mu-date-cell"
      @click="onYearCellClick(y)">
      {{ y }}
    </div>
    <div
      class="mu-date-cell"
      :disabled="nextDecadeDisabled || null"
      @click="goNextDecade">
      <mu-icon icon="chevronRight" />
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, watchEffect } from 'vue'
  import { toDateObject } from '@/utils/date'
  import { normalizeBounds, isYearOutOfRange } from './date-bounds'

  defineOptions({ name: 'MusselYearPicker' })

  const emit = defineEmits(['yearCellClick'])
  const model = defineModel({ type: Date, default: null })
  const props = defineProps({ min: [Date, String], max: [Date, String] })

  const currentYear = (new Date()).getFullYear()
  const startYear = ref(Math.floor(currentYear / 10) * 10)

  const bounds = computed(() => normalizeBounds(props.min, props.max))
  const selected = computed(() => toDateObject(model.value)?.year)
  const years = computed(() => Array.from({ length: 10 }, (_, idx) => startYear.value + idx))

  const prevDecadeDisabled = computed(() =>
    startYear.value - 10 < 0 ||
    (bounds.value.min != null && startYear.value <= bounds.value.min.year)
  )

  const nextDecadeDisabled = computed(() =>
    bounds.value.max != null && startYear.value + 10 > bounds.value.max.year
  )

  function setStartYear (year) {
    if (year >= 0) {
      startYear.value = Math.floor(year / 10) * 10
    }
  }

  function goPrevDecade () {
    if (prevDecadeDisabled.value) return

    setStartYear(startYear.value - 10)
  }

  function goNextDecade () {
    if (nextDecadeDisabled.value) return

    setStartYear(startYear.value + 10)
  }

  function onYearCellClick (year) {
    if (isYearOutOfRange(year, bounds.value)) return

    if (year !== selected.value) {
      model.value = new Date(year, 0)
    }

    emit('yearCellClick', year)
  }

  watchEffect(() => setStartYear(selected.value || currentYear))

  defineExpose({ startYear })
</script>

<style>
  .mu-year-picker {
    grid-template-columns: repeat(4, 1fr);
  }
</style>
