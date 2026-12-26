<template>
  <div class="mu-date-grid mu-decade-year-panel">
    <div class="mu-decade-year-panel__title">
      <mu-icon-button
        icon="chevronLeft"
        button-style="text"
        size="small"
        :disabled="prevDecadeDisabled"
        @click="goPrevDecade" />
      <span>{{ $t('Datetime.YEAR') }}</span>
      <mu-icon-button
        icon="chevronRight"
        button-style="text"
        size="small"
        :disabled="nextDecadeDisabled"
        @click="goNextDecade" />
    </div>
    <div
      v-for="y in years"
      :key="y"
      :present="y === currentYear || null"
      :selected="y === chosenYear || null"
      :disabled="isYearOutOfRange(y, bounds) || null"
      class="mu-date-cell"
      @click="onYearClick(y)">
      {{ y }}
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  import { t as $t } from '@/langs'
  import { isYearOutOfRange } from './date-bounds'

  defineOptions({ name: 'MusselDecadeYearPanel' })

  const emit = defineEmits(['prevDecade', 'nextDecade', 'yearClick'])

  const props = defineProps({
    startYear: { type: Number, required: true },
    chosenYear: Number,
    currentYear: { type: Number, required: true },
    years: { type: Array, required: true },
    bounds: { type: Object, required: true }
  })

  const prevDecadeDisabled = computed(() =>
    props.bounds.min != null && props.startYear <= props.bounds.min.year
  )

  const nextDecadeDisabled = computed(() =>
    props.bounds.max != null && props.startYear + 10 > props.bounds.max.year
  )

  function goPrevDecade () {
    if (prevDecadeDisabled.value) return

    emit('prevDecade')
  }

  function goNextDecade () {
    if (nextDecadeDisabled.value) return

    emit('nextDecade')
  }

  function onYearClick (year) {
    if (isYearOutOfRange(year, props.bounds)) return

    emit('yearClick', year)
  }
</script>

<style>
  .mu-decade-year-panel {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(6, 1fr);
  }

  .mu-decade-year-panel__title {
    display: flex;
    grid-column: 1 / -1;
    gap: var(--mu-base-spacing);
    align-items: center;
    justify-content: center;

    font-size: var(--mu-font-size-small);
    font-weight: 600;
    color: var(--mu-text-color-soft);
  }
</style>
