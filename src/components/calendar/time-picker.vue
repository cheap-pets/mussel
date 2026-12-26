<template>
  <div class="mu-time-picker" :style="{ '--mu-time-picker_rows': rows }">
    <div class="mu-time-picker__header">
      <span v-for="col in cols" :key="col.key">{{ col.label }}</span>
    </div>
    <div ref="body" class="mu-time-picker__body">
      <div class="mu-time-picker__flag">
        <span v-for="i in cols.length - 1" :key="i">:</span>
      </div>
      <div
        v-for="col in cols"
        :key="col.key"
        :class="['mu-time-picker__col', `mu-time-picker__${col.key}-col`]"
        @scroll="onScroll(col.key, $event)">
        <a
          v-for="(v, idx) in col.options"
          :key="idx"
          :active="(v !== '' && v === time[col.key]) || null"
          :disabled="v === '' || null"
          :data-key="v === '' ? undefined : v"
          @click="onItemClick(col.key, v)">
          {{ v === '' ? '' : padZero(v) }}
        </a>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { shallowRef, reactive, computed, watch, nextTick, onMounted } from 'vue'
  import { debounce } from 'throttle-debounce'

  import { timeStepProp } from './constants'
  import { buildTimeColumns } from './time-options'
  import { toTimeObject, toTimeString } from '@/utils/date.js'

  defineOptions({ name: 'MusselTimePicker' })

  // 标记 model 变化是否由内部滚动引起，避免 watch 回写时再次 scrollToCenter。
  let internalChange = false

  const model = defineModel({ type: String })

  const props = defineProps({
    format: { type: String, default: 'HH:mm:ss' },

    // 滚轮可视行数（奇数）：顶行 / 底行为空占位。
    rows: {
      type: Number,
      default: 5,
      validator: v => v >= 3 && v % 2 === 1
    },
    minuteStep: timeStepProp,
    secondStep: timeStepProp
  })

  const body = shallowRef()

  const time = reactive({
    hour: 0,
    minute: 0,
    second: 0
  })

  function padZero (n) {
    return String(n).padStart(2, '0')
  }

  // 数据项前后各留 (rows - 1) / 2 个空占位项，保证首尾项能滚到轮轴位置。
  const pad = computed(() => (props.rows - 1) / 2)

  function padItems (items) {
    const padding = Array.from({ length: pad.value }, () => '')

    return [...padding, ...items, ...padding]
  }

  // 可见列由步进配置生成（step 为 0 隐藏对应列），再补前后空占位。
  const cols = computed(() =>
    buildTimeColumns(props).map(col => ({ ...col, options: padItems(col.values) }))
  )

  function scrollToCenter (key, v, behavior = 'smooth') {
    const el = body.value?.querySelector(`.mu-time-picker__${key}-col > a[data-key="${v}"]`)

    if (!el) return

    const col = el.parentElement
    const top = el.offsetTop - (col.clientHeight - el.offsetHeight) / 2

    col.scrollTo({ top, behavior })
  }

  // 滚动停止后同步选中项（debounce 100ms 模拟 scrollend，兼容老浏览器）。
  function syncFromScroll (key, col) {
    const cell = col.firstElementChild.offsetHeight

    const len = col.children.length
    const p = pad.value

    let idx = Math.round((col.scrollTop + (col.clientHeight - cell) / 2) / cell)

    // 钳位到有效数据项范围，避免越界取到空占位项。
    idx = Math.max(p, Math.min(idx, len - p - 1))

    const v = Number(col.children[idx].textContent)

    if (Number.isNaN(v)) return

    time[key] = v
    internalChange = true
    model.value = toTimeString(time, props.format)
    nextTick(() => { internalChange = false })
  }

  // 每列一个稳定的 debounce 实例，否则每次 scroll 新建实例会导致去抖失效。
  const debouncedSync = {
    hour: debounce(100, col => syncFromScroll('hour', col)),
    minute: debounce(100, col => syncFromScroll('minute', col)),
    second: debounce(100, col => syncFromScroll('second', col))
  }

  function onScroll (key, e) {
    debouncedSync[key](e.currentTarget)
  }

  function onItemClick (key, v) {
    if (v !== '') scrollToCenter(key, v)
  }

  const updatePosition = debounce(100, () => {
    cols.value.forEach(col => scrollToCenter(col.key, time[col.key]))
  })

  // model 变化时同步 time；外部变化（非内部滚动）还需滚动定位。
  // immediate 分支仅同步 time，定位交给 onMounted（此时 DOM 已挂载）。
  watch(model, value => {
    Object.assign(time, toTimeObject(value))

    if (!internalChange) nextTick(updatePosition)
  }, { immediate: true })

  // 初始定位（dropdown 展开后 col 已有尺寸）。
  onMounted(updatePosition)

  defineExpose({
    updatePosition
  })
</script>

<style>
  .mu-time-picker {
    --mu-time-picker_cell-height: 32px;

    width: 100%;
    min-width: 156px;
    max-width: 240px;
    background-color: var(--mu-bg-normal);
  }

  .mu-time-picker__header {
    display: flex;
    align-items: center;

    width: 100%;
    height: 32px;
    border-radius: var(--mu-radius-control);

    font-size: var(--mu-font-size-small);

    background-color: var(--mu-bg-strong);

    & > span {
      flex: 1 1 0;
      text-align: center;
    }
  }

  .mu-time-picker__body {
    user-select: none;

    position: relative;

    display: flex;
    align-items: stretch;

    width: 100%;
    height: calc(var(--mu-time-picker_cell-height) * var(--mu-time-picker_rows, 5));
    border-radius: var(--mu-radius-control);

    font-weight: 400;

    background-color: var(--mu-bg-muted);

    & > .mu-time-picker__flag {
      position: absolute;
      top: calc((100% - var(--mu-time-picker_cell-height)) / 2);
      right: 0;
      left: 0;

      display: flex;
      align-items: center;

      height: var(--mu-time-picker_cell-height);
      border-radius: var(--mu-radius-control);

      background-color: var(--mu-primary-translucent);

      & > :first-child {
        margin-inline: auto;
      }

      & > :last-child {
        margin-right: auto;
      }
    }

    & > .mu-time-picker__col {
      scroll-behavior: smooth;
      scrollbar-width: none;
      scroll-snap-type: y mandatory;

      position: relative;
      z-index: var(--mu-z-index-above);

      overflow: auto;
      flex: 1 1 0;

      /* 上下边缘渐隐弱化空位与远端刻度，中心选中带保持在 col 外不受遮罩影响。 */
      mask-image: linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent);

      &::-webkit-scrollbar {
        display:none;
      }

      & > a {
        cursor: pointer;
        scroll-snap-align: center;

        display: flex;
        align-items: center;
        justify-content: center;

        height: var(--mu-time-picker_cell-height);

        color: var(--mu-text-color-subtle);

        &:hover {
          color: var(--mu-primary-color);
        }

        &[active] {
          font-weight: 600;
          color: var(--mu-primary-color);
        }

        &[disabled] {
          pointer-events: none;
          scroll-snap-align: none;
          color: var(--mu-text-color-muted);
        }
      }
    }
  }
</style>
