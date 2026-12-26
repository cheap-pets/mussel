<template>
  <div class="mu-week-picker" @sizechange="onResize">
    <div class="mu-date-grid mu-week-picker__head">
      <span v-for="w in daysOfWeek" :key="w">{{ w }}</span>
    </div>
    <div class="mu-week-picker__body">
      <div
        v-for="row in rows" :key="row.rowIndex"
        class="mu-week-picker__row"
        :selected="row.rowIndex === selectedRow || null"
        :disabled="row.disabled || null"
        @click="onRowClick(row)">
        <div
          v-for="cell in row.cells" :key="cell.date"
          class="mu-date-cell"
          :muted="cell.prev || cell.next"
          :present="cell.present">
          {{ cell.date }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  import { dateEquals, toDateObject } from '@/utils/date'
  import { normalizeBounds, isWeekOutOfRange } from './date-bounds'
  import { useDateGrid } from './use-date-grid'

  defineOptions({ name: 'MusselWeekPicker' })

  const emit = defineEmits(['dateCellClick'])
  const model = defineModel({ type: Date, default: null })
  const props = defineProps({
    year: Number,
    month: Number,
    weekStartsOn: Number,
    min: [Date, String],
    max: [Date, String]
  })

  const { daysOfWeek, displayDate, data, onResize } = useDateGrid(model, props)

  const bounds = computed(() => normalizeBounds(props.min, props.max))

  const disabledRows = computed(() => {
    const set = new Set()
    const cells = data.value

    for (let i = 0; i < cells.length; i += 7) {
      if (isWeekOutOfRange(cells[i], cells[i + 6], bounds.value)) {
        set.add(cells[i].rowIndex)
      }
    }

    return set
  })

  // 按 7 个一组切为行数据，整行作为单一容器参与悬停 / 选中 / 禁用渲染，
  // 避免逐格半透明背景在亚像素边界产生细缝或叠色。
  const rows = computed(() => {
    const cells = data.value
    const result = []

    for (let i = 0; i < cells.length; i += 7) {
      const rowIndex = cells[i].rowIndex

      result.push({
        rowIndex,
        disabled: disabledRows.value.has(rowIndex),
        cells: cells.slice(i, i + 7)
      })
    }

    return result
  })

  // 选中行：在网格中定位与 model 值匹配的单元格，取其行号。
  const selectedRow = computed(() => {
    const selected = toDateObject(model.value)

    if (!selected) return null

    const cell = data.value.find(c =>
      c.year === selected.year &&
      c.month === selected.month &&
      c.date === selected.date
    )

    return cell?.rowIndex ?? null
  })

  // 行选：点击任意位置选中整行，返回该行第一天的日期。
  // 若第一天属于上月（首行偏移），则返回当月 1 号。
  function onRowClick (row) {
    if (row.disabled) return

    const firstInRow = row.cells[0]
    const { year: y, month: m } = displayDate.value

    const result = firstInRow.prev
      ? new Date(y, m, 1)
      : new Date(firstInRow.year, firstInRow.month, firstInRow.date)

    if (!dateEquals(result, model.value)) {
      model.value = result
    }

    emit('dateCellClick', firstInRow)
  }
</script>

<style>
  .mu-week-picker {
    position: relative;
    display: flex;
    flex-direction: column;
  }

  .mu-week-picker--masked {
    pointer-events: none;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgb(0 0 0 / 10%);
    }
  }

  .mu-week-picker__head {
    grid-template-columns: repeat(7, 1fr);
    place-items: center;

    height: var(--mu-date-picker_head-height, 32px);

    font-weight: 600;
    color: var(--mu-text-color-soft);
  }

  .mu-week-picker__body {
    cursor: default;

    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--mu-half-spacing);

    font-size: var(--mu-font-size-normal);
    font-weight: 400;
    color: var(--mu-text-color-normal);
  }

  /* 整行背景为单个圆角矩形，悬停与选中共用，列间距与 date-picker 保持一致。 */
  .mu-week-picker__row {
    cursor: pointer;

    display: grid;
    grid-template-columns: repeat(7, 1fr);
    flex: 1;
    gap: var(--mu-half-spacing);

    border-radius: var(--mu-radius-control);

    &:hover {
      background-color: var(--mu-gray-translucent);
    }

    &[selected] {
      font-weight: 600;
      color: var(--mu-primary-color);
      background-color: var(--mu-primary-translucent);
    }

    &[disabled] {
      pointer-events: none;
      color: var(--mu-text-color-muted);
    }

    & > .mu-date-cell {
      border-radius: 0;
      background-color: transparent;
    }

    & > .mu-date-cell:hover {
      background-color: transparent;
    }

    /* 禁用行内的日期格保持 muted 文字色，避免 [present] 颜色干扰。 */
    &[disabled] > .mu-date-cell {
      color: var(--mu-text-color-muted);
    }
  }
</style>
