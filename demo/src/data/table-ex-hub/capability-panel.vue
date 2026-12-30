<template>
  <div class="tex-hub">
    <div class="tex-card">
      <div class="tex-toolbar">
        <div class="tex-toolbar__row">
          <div class="tex-pills">
            <button
              v-for="item in CAPABILITY_SCENES"
              :key="item.value"
              type="button"
              class="tex-pill"
              :class="{ 'tex-pill--active': scene === item.value }"
              @click="scene = item.value">
              {{ item.label }}
            </button>
          </div>
          <span class="tex-spacer" />
          <span class="tex-card__subtitle">{{ activeSceneDesc }}</span>
        </div>

        <div class="tex-toolbar__row">
          <div class="tex-field">
            <span class="tex-field__label">网格</span>
            <div class="tex-pills">
              <button
                v-for="g in gridlineOptions"
                :key="g"
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': gridlines === g }"
                @click="gridlines = g">
                {{ g }}
              </button>
            </div>
          </div>

          <div class="tex-divider" />

          <div class="tex-field">
            <span class="tex-field__label">悬停</span>
            <div class="tex-pills">
              <button
                v-for="m in hoverOptions"
                :key="m"
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': hoverMode === m }"
                @click="hoverMode = m">
                {{ m }}
              </button>
            </div>
          </div>

          <div class="tex-divider" />

          <div class="tex-field">
            <span class="tex-field__label">编辑</span>
            <mu-switch v-model="editable" />
          </div>
          <div class="tex-field">
            <span class="tex-field__label">调宽</span>
            <mu-switch v-model="resizable" />
          </div>
          <div class="tex-field">
            <span class="tex-field__label">斑马纹</span>
            <mu-switch v-model="striped" />
          </div>
          <div class="tex-field">
            <span class="tex-field__label">固定列</span>
            <mu-input v-model="fixedInput" class="tex-input--xs" placeholder="0" />
          </div>

          <template v-if="scene === 'all'">
            <div class="tex-divider" />
            <div class="tex-field">
              <span class="tex-field__label">规模</span>
              <div class="tex-pills">
                <button
                  v-for="s in scaleOptions"
                  :key="s.value"
                  type="button"
                  class="tex-pill"
                  :class="{ 'tex-pill--active': allScale === s.value }"
                  @click="switchAllScale(s.value)">
                  {{ s.label }}
                </button>
              </div>
            </div>
          </template>

          <template v-if="scene === 'tree'">
            <div class="tex-divider" />
            <mu-button size="small" caption="展开全部" @click="tableRef?.expandAll()" />
            <mu-button size="small" caption="收起全部" @click="tableRef?.collapseAll()" />
          </template>

          <template v-if="scene === 'empty'">
            <div class="tex-divider" />
            <div class="tex-pills">
              <button
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': emptyMode === 'slot' }"
                @click="emptyMode = 'slot'">
                #empty 插槽
              </button>
              <button
                type="button"
                class="tex-pill"
                :class="{ 'tex-pill--active': emptyMode === 'text' }"
                @click="emptyMode = 'text'">
                emptyText
              </button>
            </div>
          </template>

          <span class="tex-spacer" />

          <div class="tex-field">
            <mu-input v-model="jumpInput" class="tex-input--xs" placeholder="行号" />
            <mu-button size="small" caption="跳转" @click="onJump" />
            <mu-button size="small" caption="刷新主题" @click="onRefreshTheme" />
          </div>
        </div>
      </div>

      <div class="tex-stage-wrap">
        <div
          ref="stageRef"
          class="tex-stage"
          :style="{ width: stageWidth ? `${stageWidth}px` : '100%', height: `${stageHeight}px` }">
          <mu-table-ex
            :key="stageKey"
            ref="tableRef"
            key-field="id"
            :columns="currentColumns"
            :records="currentRecords"
            :records-version="recordsVersion"
            :selected-record-key="selectedKey"
            :header-checked="headerChecked"
            :order-by="orderBy"
            :fixed-left-columns="fixedLeftColumns"
            :gridlines="gridlines"
            :hover-mode="hoverMode"
            :striped="striped"
            :editable="editable"
            :resizable="resizable"
            :placeholder="placeholder"
            :empty-text="emptyMode === 'text' ? '暂无匹配数据（emptyText）' : ''"
            :tree="scene === 'tree'"
            :tree-props="treeProps"
            :default-expand-level="0"
            :span-method="scene === 'spans' ? showcaseSpanMethod : null"
            @header-click="col => logEvent('header-click', col?.caption || col?.field)"
            @cell-click="p => logEvent('cell-click', `row=${p.recordIndex} col=${p.column?.field || p.column?.type}`)"
            @cell-item-click="p => logEvent('cell-item-click', p.item?.label || p.tag?.caption || p.button?.caption || p.item || p.tag)"
            @cell-button-click="p => logEvent('cell-button-click', `row=${p.recordIndex} col=${p.column?.field}`)"
            @update:header-checked="onHeaderChecked"
            @update:cell-value="onCellValue"
            @update:selected-record-key="onSelectedKey"
            @update:order-by="onOrderBy"
            @tree-expand="onTreeExpand"
            @tree-collapse="p => logEvent('tree-collapse', `key=${p.key}`)"
            @column-resize="p => logEvent('column-resize', `${p.column?.caption || p.column?.field} -> ${p.width}px`)">
            <template v-if="scene === 'empty' && emptyMode === 'slot'" #empty>
              <div class="tex-empty-slot">
                <div class="tex-empty-slot__title">
                  暂无数据
                </div>
                <div>自定义 #empty 插槽内容，支持任意 Vue 模板</div>
              </div>
            </template>
          </mu-table-ex>
          <div
            class="tex-resize-handle"
            title="拖拽调整舞台宽高"
            @pointerdown="onResizeStart" />
        </div>
      </div>
    </div>

    <div class="tex-grid-2">
      <div class="tex-card">
        <div class="tex-card__header">
          <span class="tex-card__title">运行态内省</span>
          <span class="tex-card__subtitle">每 300ms 同步</span>
        </div>
        <div class="tex-card__body">
          <div class="tex-kv">
            <span class="tex-kv__k">当前场景</span>
            <span class="tex-kv__v">{{ scene }} ({{ currentRecords.length }} 行 × {{ currentColumns.length }} 列)</span>
            <span class="tex-kv__k">rowGeometryMode</span>
            <span class="tex-kv__v">{{ info?.rowGeometryMode ?? '—' }}</span>
            <span class="tex-kv__k">viewRows</span>
            <span class="tex-kv__v">{{ viewRowsText }}</span>
            <span class="tex-kv__k">selectedCell</span>
            <span class="tex-kv__v">{{ selectedCellText }}</span>
            <span class="tex-kv__k">orderBy</span>
            <span class="tex-kv__v">{{ orderBy || '—' }}</span>
            <span class="tex-kv__k">lastPaint</span>
            <span class="tex-kv__v">{{ lastPaintText }}</span>
            <span class="tex-kv__k">lastRelayout</span>
            <span class="tex-kv__v">{{ lastRelayoutText }}</span>
            <span class="tex-kv__k">舞台尺寸</span>
            <span class="tex-kv__v">{{ stageWidth || 'auto' }} × {{ stageHeight }}</span>
          </div>
        </div>
      </div>

      <div class="tex-card">
        <div class="tex-card__header">
          <span class="tex-card__title">事件日志（{{ logs.length }}）</span>
          <mu-button size="small" caption="清空" @click="logs.length = 0" />
        </div>
        <ol v-if="logs.length" class="tex-log-list">
          <li v-for="entry in logs" :key="entry.seq" class="tex-log-item">
            <span class="tex-log-item__seq">#{{ entry.seq }}</span>
            <span class="tex-log-item__name">{{ entry.name }}</span>
            <span class="tex-log-item__detail">{{ entry.detail }}</span>
          </li>
        </ol>
        <div v-else class="tex-muted-empty">
          点击表头、单元格、条目、编辑或排序后在此实时记录
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'

  import { MuTableEx } from '../../../../src/components/table/ex/index.js'
  import {
    CAPABILITY_SCENES,
    createShowcaseColumns,
    createShowcaseRecords,
    createEditableColumns,
    createEditableRecords,
    createTreeColumns,
    createTreeRecords,
    createSpanColumns,
    createSpanRecords,
    showcaseSpanMethod,
    createMultilineColumns,
    createMultilineRecords
  } from './data.js'

  const gridlineOptions = ['all', 'row', 'column', 'none']
  const hoverOptions = ['row', 'cell', 'column', 'cross', 'none']
  const scaleOptions = [
    { value: 200, label: '200 行' },
    { value: 10000, label: '10k 行' },
    { value: 100000, label: '100k 行' }
  ]

  const treeProps = { key: 'id', parentKey: 'pid', isLeaf: 'isLeaf' }

  const scene = ref('all')
  const gridlines = ref('all')
  const hoverMode = ref('row')
  const editable = ref(true)
  const resizable = ref(true)
  const striped = ref(true)
  const fixedInput = ref('2')
  const jumpInput = ref('')
  const placeholder = ref('—')
  const emptyMode = ref('slot')
  const allScale = ref(200)

  const tableRef = ref(null)
  const stageRef = ref(null)
  const stageWidth = ref(0)
  const stageHeight = ref(460)

  const selectedKey = ref(null)
  const orderBy = ref('')
  const recordsVersion = ref(0)
  const headerChecked = reactive({ checked: false })
  const info = ref(null)
  const logs = reactive([])
  let logSeq = 0
  let lazyLoaded = false

  const allColumns = ref(createShowcaseColumns())
  const allRecords = ref(createShowcaseRecords(200))
  const editableColumns = ref(createEditableColumns())
  const editableRecords = ref(createEditableRecords(120))
  const treeColumns = ref(createTreeColumns())
  const treeRecords = ref(createTreeRecords())
  const spanColumns = ref(createSpanColumns())
  const spanRecords = ref(createSpanRecords())
  const multilineColumns = ref(createMultilineColumns())
  const multilineRecords = ref(createMultilineRecords())

  const stageKey = computed(() => `${scene.value}:${scene.value === 'all' ? allScale.value : 'd'}`)

  const currentColumns = computed(() => {
    if (scene.value === 'editable') return editableColumns.value
    if (scene.value === 'tree') return treeColumns.value
    if (scene.value === 'spans') return spanColumns.value
    if (scene.value === 'multiline') return multilineColumns.value

    return allColumns.value
  })

  const currentRecords = computed(() => {
    if (scene.value === 'editable') return editableRecords.value
    if (scene.value === 'tree') return treeRecords.value
    if (scene.value === 'spans') return spanRecords.value
    if (scene.value === 'multiline') return multilineRecords.value
    if (scene.value === 'empty') return []

    return allRecords.value
  })

  const activeSceneDesc = computed(() =>
    CAPABILITY_SCENES.find(item => item.value === scene.value)?.desc ?? ''
  )

  const fixedLeftColumns = computed(() => {
    const n = Number(fixedInput.value)

    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  })

  const viewRowsText = computed(() => {
    const vr = info.value?.viewRows

    return vr ? `[${vr.start}, ${vr.end}) (${vr.count})` : '—'
  })

  const selectedCellText = computed(() => {
    const sc = info.value?.selectedCell

    return sc ? `(${sc.row}, ${sc.col})` : '—'
  })

  const lastPaintText = computed(() => {
    const p = info.value?.lastPaint

    return p ? `${p.elapsed.toFixed(2)} ms · rows [${p.rowStart}, ${p.rowEnd})` : '—'
  })

  const lastRelayoutText = computed(() => {
    const r = info.value?.lastRelayout

    return r ? `${r.elapsed.toFixed(2)} ms · scan=${r.scanCount} · rebuild=${r.rebuild}` : '—'
  })

  function logEvent (name, detail) {
    logs.unshift({ seq: ++logSeq, name, detail: String(detail ?? '') })

    if (logs.length > 150) logs.length = 150
  }

  function switchAllScale (count) {
    allScale.value = count
    allRecords.value = createShowcaseRecords(count)
    selectedKey.value = null
    logEvent('scale', `${count} 行`)
  }

  function onHeaderChecked (col, checked) {
    headerChecked.checked = checked

    if (col?.field) {
      for (const row of currentRecords.value) row[col.field] = checked
      recordsVersion.value++
    }

    logEvent('update:header-checked', `${col?.field}=${checked}`)
  }

  function onCellValue ({ record, recordIndex, column, value }) {
    if (record && column?.field) {
      record[column.field] = value
      recordsVersion.value++
    }

    logEvent('update:cell-value', `row=${recordIndex} ${column?.field}=${JSON.stringify(value)}`)
  }

  function onSelectedKey (key) {
    selectedKey.value = key
    logEvent('update:selected-record-key', key)
  }

  function onOrderBy (next) {
    orderBy.value = next
    logEvent('update:order-by', next || '(清空)')

    if (!next || scene.value === 'tree' || scene.value === 'spans') return

    const [field, dir] = next.split(':')
    const sign = dir === 'desc' ? -1 : 1
    const sorted = [...currentRecords.value].sort((a, b) => {
      const av = a?.[field]
      const bv = b?.[field]

      if (av === bv) return 0
      if (av == null) return 1
      if (bv == null) return -1

      return av > bv ? sign : -sign
    })

    if (scene.value === 'all') allRecords.value = sorted
    else if (scene.value === 'editable') editableRecords.value = sorted
    else if (scene.value === 'multiline') multilineRecords.value = sorted
  }

  function onTreeExpand ({ key }) {
    logEvent('tree-expand', `key=${key}`)

    if (key === 1001 && !lazyLoaded) {
      lazyLoaded = true
      setTimeout(() => {
        treeRecords.value.push(
          { id: 9001, pid: 1001, name: '后端架构组（懒加载）', kind: '小组', count: 48, date: '2026-12-01', memo: '异步回填子级 1' },
          { id: 9002, pid: 1001, name: '前端体验组（懒加载）', kind: '小组', count: 42, date: '2026-12-02', memo: '异步回填子级 2' },
          { id: 9003, pid: 1001, name: '质量工程组（懒加载）', kind: '小组', count: 38, date: '2026-12-03', memo: '异步回填子级 3' }
        )
        recordsVersion.value++
        logEvent('lazy-loaded', 'id=1001 回填 3 个子节点')
      }, 450)
    }
  }

  function onJump () {
    const target = Number(jumpInput.value)

    if (!Number.isFinite(target)) return

    tableRef.value?.scrollToRecord(target)
    logEvent('scrollToRecord', target)
  }

  function onRefreshTheme () {
    tableRef.value?.refreshTheme()
    logEvent('refreshTheme', 'ok')
  }

  function onResizeStart (event) {
    event.preventDefault()

    const box = stageRef.value?.getBoundingClientRect()

    if (!box) return

    const startX = event.clientX
    const startY = event.clientY
    const baseW = box.width
    const baseH = box.height

    const onMove = e => {
      stageWidth.value = Math.max(420, Math.round(baseW + e.clientX - startX))
      stageHeight.value = Math.max(240, Math.round(baseH + e.clientY - startY))
    }

    const onEnd = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }

  watch(scene, val => {
    selectedKey.value = null
    orderBy.value = ''

    if (val === 'spans') fixedInput.value = '0'
    else if (val === 'all') fixedInput.value = '2'
    else fixedInput.value = '1'
  })

  let pollTimer = null

  onMounted(() => {
    pollTimer = setInterval(() => {
      info.value = tableRef.value?.getLayoutInfo?.() ?? null
    }, 300)
  })

  onUnmounted(() => {
    clearInterval(pollTimer)
  })
</script>
