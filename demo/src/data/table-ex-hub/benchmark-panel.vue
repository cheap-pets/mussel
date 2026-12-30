<template>
  <div class="tex-hub">
    <div class="tex-kpi-grid">
      <div class="tex-kpi">
        <span class="tex-kpi__label">records 构建</span>
        <span class="tex-kpi__value">{{ fmtMs(lastRun?.buildMs) }}</span>
        <span class="tex-kpi__hint">{{ scaleRows.toLocaleString() }} 行 · ms</span>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">首次 relayout</span>
        <span class="tex-kpi__value tex-kpi__value--accent">{{ fmtMs(lastRun?.relayoutMs) }}</span>
        <span class="tex-kpi__hint">scan={{ lastRun?.scanCount ?? '—' }} · {{ lastRun?.mode ?? '—' }}</span>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">首绘 paint</span>
        <span class="tex-kpi__value tex-kpi__value--ok">{{ fmtMs(lastRun?.paintMs) }}</span>
        <span class="tex-kpi__hint">rebuild={{ lastRun?.rebuild ?? '—' }} · ms</span>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">滚动平均 paint</span>
        <span class="tex-kpi__value">{{ fmtMs(lastRun?.scroll?.avgPaintMs) }}</span>
        <span class="tex-kpi__hint">
          {{ lastRun?.scroll ? `max ${fmtMs(lastRun.scroll.maxPaintMs)} ms · ${lastRun.scroll.paints} 帧` : '点击自动滚动采集' }}
        </span>
      </div>
    </div>

    <div class="tex-card">
      <div class="tex-toolbar">
        <div class="tex-toolbar__row">
          <div class="tex-field">
            <span class="tex-field__label">场景</span>
            <div class="tex-pills">
              <button
                v-for="(def, key) in BENCH_SCENES"
                :key="key"
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': scene === key }"
                :disabled="running"
                @click="scene = key">
                {{ def.label }}
              </button>
            </div>
          </div>

          <div class="tex-divider" />

          <div class="tex-field">
            <span class="tex-field__label">规模</span>
            <div class="tex-pills">
              <button
                v-for="opt in BENCH_SCALE_OPTIONS"
                :key="opt.value"
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': scaleKey === opt.value }"
                :disabled="running"
                @click="scaleKey = opt.value">
                {{ opt.label }}
              </button>
            </div>
          </div>

          <span class="tex-spacer" />

          <span class="tex-card__subtitle">{{ status }}</span>
        </div>

        <div class="tex-toolbar__row">
          <mu-button size="small" caption="重跑当前" :disabled="running" @click="runCurrent" />
          <mu-button size="small" caption="引用双替换" :disabled="running" @click="runReferenceSwap" />
          <mu-button size="small" caption="自动滚动 100 帧" :disabled="running" @click="runScrollBenchmark" />
          <mu-button size="small" color="primary" caption="运行全部 12 组合" :disabled="running" @click="runAllScenarios" />
          <span v-if="lastRun?.swap" class="tex-card__subtitle">
            引用替换：wall {{ fmtMs(lastRun.swap.wallMs) }} ms · relayout {{ fmtMs(lastRun.swap.relayoutMs) }} ms · scan={{ lastRun.swap.scanCount }}
          </span>
        </div>
      </div>

      <div class="tex-stage-wrap">
        <div class="tex-stage" style="height: 380px">
          <mu-table-ex
            :key="runKey"
            ref="tableRef"
            key-field="id"
            :columns="stageColumns"
            :records="stageRecords"
            striped />
        </div>
      </div>
    </div>

    <div class="tex-card">
      <div class="tex-card__header">
        <span class="tex-card__title">汇总矩阵（场景 × 规模）</span>
        <span class="tex-card__subtitle">相对柱条按当前矩阵最大首次 relayout 耗时归一化</span>
      </div>
      <div v-if="summaryRows.length" class="tex-matrix">
        <table>
          <thead>
            <tr>
              <th>场景</th>
              <th class="num">规模</th>
              <th class="num">构建 ms</th>
              <th class="num">relayout ms</th>
              <th class="tex-matrix__bar-cell">relayout 占比</th>
              <th class="num">scanCount</th>
              <th class="num">paint ms</th>
              <th>mode</th>
              <th class="num">端到端 ms</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in summaryRows" :key="row.key">
              <td>{{ row.label }}</td>
              <td class="num">{{ row.rows.toLocaleString() }}</td>
              <td class="num">{{ fmtMs(row.buildMs) }}</td>
              <td class="num">{{ fmtMs(row.relayoutMs) }}</td>
              <td class="tex-matrix__bar-cell">
                <div class="tex-progress">
                  <div
                    class="tex-progress__bar"
                    :style="{ width: `${barWidth(row.relayoutMs)}%` }" />
                </div>
              </td>
              <td class="num">{{ row.scanCount }}</td>
              <td class="num">{{ fmtMs(row.paintMs) }}</td>
              <td>{{ row.mode }}</td>
              <td class="num">{{ fmtMs(row.totalMs) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="tex-muted-empty">
        点击「运行全部 12 组合」或切换场景生成对照矩阵
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, watch, onMounted } from 'vue'

  import { MuTableEx } from '../../../../src/components/table/ex/index.js'
  import { BENCH_SCENES, BENCH_SCALE_OPTIONS } from './data.js'

  const SCROLL_STEPS = 100
  const SCROLL_BUDGET_MS = 15000

  const scene = ref('single')
  const scaleKey = ref('10k')
  const runKey = ref(0)
  const tableRef = ref(null)
  const stageRecords = ref([])
  const stageColumns = ref([])
  const running = ref(false)
  const status = ref('准备就绪')
  const lastRun = ref(null)
  const summaryRows = ref([])

  const scaleRows = computed(() =>
    BENCH_SCALE_OPTIONS.find(opt => opt.value === scaleKey.value)?.rows ?? 10000
  )

  const maxRelayoutMs = computed(() =>
    Math.max(1, ...summaryRows.value.map(row => row.relayoutMs || 0))
  )

  function barWidth (ms) {
    if (typeof ms !== 'number') return 0

    return Math.max(4, Math.round((ms / maxRelayoutMs.value) * 100))
  }

  function nextFrame () {
    return new Promise(resolve => {
      let done = false
      const finish = () => {
        if (done) return
        done = true
        resolve()
      }

      requestAnimationFrame(finish)
      setTimeout(finish, 32)
    })
  }

  function readLayout () {
    try {
      return tableRef.value?.getLayoutInfo?.() ?? null
    } catch {
      return null
    }
  }

  async function waitForLayout (predicate, timeout = 4000) {
    const start = performance.now()

    while (performance.now() - start < timeout) {
      await nextFrame()
      const layout = readLayout()

      if (predicate(layout)) return layout
    }

    return null
  }

  function upsertSummary (row) {
    const existing = summaryRows.value.find(item => item.key === row.key)

    if (existing) Object.assign(existing, row)
    else summaryRows.value.push(row)
  }

  async function performRun (sceneKey, rows) {
    const def = BENCH_SCENES[sceneKey]
    const totalStart = performance.now()
    const buildStart = performance.now()

    stageRecords.value = def.records(rows)
    const buildMs = performance.now() - buildStart

    stageColumns.value = def.columns()
    runKey.value++

    const layout = await waitForLayout(l => l?.lastRelayout != null && l?.lastPaint != null)
    const relayout = layout?.lastRelayout ?? null

    const result = {
      key: `${sceneKey}@${rows}`,
      label: def.label,
      rows,
      buildMs,
      relayoutMs: relayout?.elapsed ?? null,
      scanCount: relayout?.scanCount ?? null,
      rebuild: relayout?.rebuild ?? null,
      paintMs: layout?.lastPaint?.elapsed ?? null,
      mode: layout?.rowGeometryMode ?? '—',
      totalMs: performance.now() - totalStart,
      swap: null,
      scroll: null
    }

    lastRun.value = result

    if (layout) upsertSummary(result)

    status.value = layout ? `${def.label} @ ${rows.toLocaleString()} 完成` : '布局超时'
  }

  async function runCurrent () {
    if (running.value) return

    running.value = true
    status.value = `运行中：${BENCH_SCENES[scene.value].label} @ ${scaleRows.value.toLocaleString()} …`
    await performRun(scene.value, scaleRows.value)
    running.value = false
  }

  async function runReferenceSwap () {
    if (running.value || !tableRef.value) return

    const before = readLayout()

    if (!before?.lastRelayout) return

    running.value = true
    status.value = '引用双替换中 …'

    const def = BENCH_SCENES[scene.value]
    const start = performance.now()

    stageRecords.value = def.records(scaleRows.value)
    stageColumns.value = def.columns()

    const layout = await waitForLayout(
      l => l?.lastRelayout != null && l.lastRelayout.elapsed !== before.lastRelayout.elapsed
    )

    if (lastRun.value) {
      lastRun.value.swap = layout
        ? {
            wallMs: performance.now() - start,
            relayoutMs: layout.lastRelayout.elapsed,
            scanCount: layout.lastRelayout.scanCount
          }
        : null
    }

    status.value = layout ? '引用双替换完成' : '引用双替换超时'
    running.value = false
  }

  async function runScrollBenchmark () {
    const instance = tableRef.value

    if (running.value || !instance) return

    running.value = true
    status.value = `滚动采样 ${SCROLL_STEPS} 帧 …`

    const total = stageRecords.value.length
    const base = Math.min(10, Math.max(0, total - 2))
    const stride = Math.max(1, Math.floor((total - base - 1) / SCROLL_STEPS))
    const deadline = performance.now() + SCROLL_BUDGET_MS
    const samples = []
    let prevKey = ''

    for (let i = 0; i < SCROLL_STEPS; i++) {
      instance.scrollToRecord(base + 1 + i * stride)
      await nextFrame()

      if (performance.now() > deadline) break

      const paint = readLayout()?.lastPaint

      if (paint) {
        const key = `${paint.rowStart}:${paint.rowEnd}:${paint.elapsed}`

        if (key !== prevKey) {
          prevKey = key
          samples.push(paint.elapsed)
        }
      }
    }

    if (lastRun.value) {
      lastRun.value.scroll = {
        paints: samples.length,
        avgPaintMs: samples.length ? samples.reduce((s, v) => s + v, 0) / samples.length : null,
        maxPaintMs: samples.length ? Math.max(...samples) : null
      }
    }

    status.value = `滚动采样完成（${samples.length} 帧）`
    running.value = false
  }

  async function runAllScenarios () {
    if (running.value) return

    running.value = true

    for (const opt of BENCH_SCALE_OPTIONS) {
      for (const key of Object.keys(BENCH_SCENES)) {
        scene.value = key
        scaleKey.value = opt.value
        status.value = `运行矩阵：${BENCH_SCENES[key].label} @ ${opt.label} …`
        await performRun(key, opt.rows)
        await nextFrame()
      }
    }

    status.value = '全部 12 组基准运行完成'
    running.value = false
  }

  function fmtMs (value) {
    return typeof value === 'number' ? value.toFixed(1) : '—'
  }

  watch([scene, scaleKey], () => {
    if (!running.value) runCurrent()
  })

  onMounted(() => {
    runCurrent()
  })
</script>
