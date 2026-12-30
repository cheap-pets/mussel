<template>
  <div class="tex-hub">
    <div class="tex-kpi-grid">
      <div class="tex-kpi">
        <span class="tex-kpi__label">通过率</span>
        <span
          class="tex-kpi__value"
          :class="summary.failed > 0 ? 'tex-kpi__value--fail' : 'tex-kpi__value--ok'">
          {{ summary.total ? `${Math.round((summary.passed / summary.total) * 100)}%` : '—' }}
        </span>
        <div class="tex-progress">
          <div
            class="tex-progress__bar"
            :class="summary.failed > 0 ? 'tex-progress__bar--fail' : 'tex-progress__bar--ok'"
            :style="{ width: `${summary.total ? (summary.passed / summary.total) * 100 : 0}%` }" />
        </div>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">通过 / 总计</span>
        <span class="tex-kpi__value">{{ summary.passed }} / {{ summary.total }}</span>
        <span class="tex-kpi__hint">{{ moduleGroups.length }} 个自检模块</span>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">失败项</span>
        <span
          class="tex-kpi__value"
          :class="summary.failed > 0 ? 'tex-kpi__value--fail' : 'tex-kpi__value--ok'">
          {{ summary.failed }}
        </span>
        <span class="tex-kpi__hint">{{ summary.failed > 0 ? '已自动展开并置顶' : '全部通过' }}</span>
      </div>
      <div class="tex-kpi">
        <span class="tex-kpi__label">执行耗时</span>
        <span class="tex-kpi__value tex-kpi__value--accent">{{ elapsedMs.toFixed(1) }}</span>
        <span class="tex-kpi__hint">ms · 第 {{ runTimes }} 次执行</span>
      </div>
    </div>

    <div class="tex-card">
      <div class="tex-toolbar">
        <div class="tex-toolbar__row">
          <div class="tex-pills">
            <button
              type="button"
              class="tex-pill"
              :class="{ 'tex-pill--active': statusFilter === 'all' }"
              @click="statusFilter = 'all'">
              全部
              <span class="tex-pill__count">{{ summary.total }}</span>
            </button>
            <button
              type="button"
              class="tex-pill"
              :class="{ 'tex-pill--active': statusFilter === 'fail', 'tex-pill--danger': summary.failed > 0 }"
              @click="statusFilter = 'fail'">
              仅失败
              <span class="tex-pill__count">{{ summary.failed }}</span>
            </button>
            <button
              type="button"
              class="tex-pill"
              :class="{ 'tex-pill--active': statusFilter === 'pass' }"
              @click="statusFilter = 'pass'">
              仅通过
              <span class="tex-pill__count">{{ summary.passed }}</span>
            </button>
          </div>

          <mu-input
            v-model="keyword"
            class="tex-input--search"
            placeholder="搜索用例名、模块或报错 …" />

          <span class="tex-spacer" />

          <mu-button
            v-if="summary.failed > 0"
            size="small"
            caption="复制失败详情"
            @click="copyFailures" />
          <mu-button size="small" caption="全部展开" @click="setAllExpanded(true)" />
          <mu-button size="small" caption="全部折叠" @click="setAllExpanded(false)" />
          <mu-button size="small" color="primary" caption="重跑自检" @click="execute" />
        </div>

        <div class="tex-toolbar__row">
          <div class="tex-pills">
            <button
              type="button"
              class="tex-pill"
              :class="{ 'tex-pill--active': moduleFilter === 'all' }"
              @click="moduleFilter = 'all'">
              全部模块
            </button>
            <button
              v-for="group in moduleGroups"
              :key="group.module"
              type="button"
              class="tex-pill"
              :class="{
                'tex-pill--active': moduleFilter === group.module,
                'tex-pill--danger': group.failed > 0
              }"
              @click="moduleFilter = group.module">
              {{ group.module }}
              <span class="tex-pill__count">{{ group.passed }}/{{ group.items.length }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="tex-card__body">
        <div v-if="visibleGroups.length" class="tex-check-groups">
          <div
            v-for="group in visibleGroups"
            :key="group.module"
            class="tex-check-group">
            <div
              class="tex-check-group__head"
              @click="toggleGroup(group.module)">
              <span>{{ isExpanded(group.module) ? '▾' : '▸' }}</span>
              <span class="tex-check-group__name">{{ group.module }}</span>
              <span
                class="tex-check-group__stats"
                :class="{ 'tex-check-group__stats--fail': group.failed > 0 }">
                {{ group.passed }} / {{ group.items.length }} 通过
                <template v-if="group.failed > 0">
                  · {{ group.failed }} 失败
                </template>
              </span>
              <span class="tex-spacer" />
              <div class="tex-progress" style="width: 120px">
                <div
                  class="tex-progress__bar"
                  :class="group.failed > 0 ? 'tex-progress__bar--fail' : 'tex-progress__bar--ok'"
                  :style="{ width: `${group.items.length ? (group.passed / group.items.length) * 100 : 0}%` }" />
              </div>
            </div>

            <ul v-if="isExpanded(group.module)" class="tex-check-list">
              <li
                v-for="item in group.items"
                :key="item.name"
                class="tex-check-item"
                :class="item.passed ? 'tex-check-item--pass' : 'tex-check-item--fail'">
                <span class="tex-check-item__mark">{{ item.passed ? '✓' : '✗' }}</span>
                <span class="tex-check-item__name">{{ item.name }}</span>
                <span class="tex-check-item__detail">{{ item.passed ? item.detail : item.error }}</span>
              </li>
            </ul>
          </div>
        </div>
        <div v-else class="tex-muted-empty">
          当前筛选条件下无匹配自检项
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, reactive, computed, watch } from 'vue'

  const props = defineProps({
    results: { type: Array, default: () => [] },
    elapsedMs: { type: Number, default: 0 },
    runTimes: { type: Number, default: 0 }
  })

  const emit = defineEmits(['rerun'])

  const statusFilter = ref('all')
  const moduleFilter = ref('all')
  const keyword = ref('')
  const expandedMap = reactive({})

  const summary = computed(() => {
    let passed = 0

    for (const item of props.results) {
      if (item.passed) passed++
    }

    const total = props.results.length

    return { total, passed, failed: total - passed }
  })

  const moduleGroups = computed(() => {
    const map = new Map()

    for (const item of props.results) {
      let group = map.get(item.module)

      if (!group) {
        group = { module: item.module, items: [], passed: 0, failed: 0 }
        map.set(item.module, group)
      }

      group.items.push(item)

      if (item.passed) group.passed++
      else group.failed++
    }

    return [...map.values()].sort((a, b) => b.failed - a.failed)
  })

  const visibleGroups = computed(() => {
    const query = keyword.value.trim().toLowerCase()

    return moduleGroups.value
      .filter(group => moduleFilter.value === 'all' || group.module === moduleFilter.value)
      .map(group => {
        const items = group.items.filter(item => {
          if (statusFilter.value === 'fail' && item.passed) return false
          if (statusFilter.value === 'pass' && !item.passed) return false

          if (!query) return true

          return (
            item.name.toLowerCase().includes(query) ||
            item.module.toLowerCase().includes(query) ||
            (item.error || '').toLowerCase().includes(query) ||
            (item.detail || '').toLowerCase().includes(query)
          )
        })

        return { ...group, items }
      })
      .filter(group => group.items.length > 0)
  })

  function isExpanded (module) {
    return expandedMap[module] === true
  }

  function toggleGroup (module) {
    expandedMap[module] = !isExpanded(module)
  }

  function setAllExpanded (value) {
    for (const group of moduleGroups.value) expandedMap[group.module] = value
  }

  function execute () {
    emit('rerun')
  }

  watch(
    () => props.results,
    list => {
      const nextFailed = new Set(list.filter(item => !item.passed).map(item => item.module))

      for (const group of moduleGroups.value) {
        if (!(group.module in expandedMap)) {
          expandedMap[group.module] = nextFailed.has(group.module)
        } else if (nextFailed.has(group.module)) {
          expandedMap[group.module] = true
        }
      }
    },
    { immediate: true }
  )

  async function copyFailures () {
    const lines = props.results
      .filter(item => !item.passed)
      .map(item => `[${item.module}] ${item.name}: ${item.error}`)

    if (!lines.length) return

    try {
      await navigator.clipboard.writeText(lines.join('\n'))
    } catch {
      // 忽略剪贴板权限拒绝
    }
  }
</script>
