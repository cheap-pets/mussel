<template>
  <demo-page path="data/table-ex-hub" wide>
    <div class="tex-hub">
      <section class="tex-hub__hero">
        <div class="tex-hub__intro">
          <h1 class="tex-hub__title">
            TableEx 工作台
            <span class="tex-hub__badge">Canvas</span>
          </h1>
          <p class="tex-hub__desc">
            集表格能力演示、性能基准矩阵与全量模块自检于一体的统一演示入口
          </p>
        </div>

        <nav class="tex-hub__nav" aria-label="TableEx 视图切换">
          <button
            type="button"
            class="tex-hub__tab"
            :class="{ 'tex-hub__tab--active': activeTab === 'capability' }"
            @click="activeTab = 'capability'">
            能力演示
          </button>
          <button
            type="button"
            class="tex-hub__tab"
            :class="{ 'tex-hub__tab--active': activeTab === 'benchmark' }"
            @click="activeTab = 'benchmark'">
            性能演示
          </button>
          <button
            type="button"
            class="tex-hub__tab"
            :class="{ 'tex-hub__tab--active': activeTab === 'checks' }"
            @click="activeTab = 'checks'">
            自检项
            <span
              v-if="checkSummary"
              class="tex-hub__tab-pill"
              :class="checkSummary.failed > 0 ? 'tex-hub__tab-pill--fail' : 'tex-hub__tab-pill--ok'">
              {{ checkSummary.passed }}/{{ checkSummary.total }}
            </span>
          </button>
        </nav>
      </section>

      <capability-panel v-if="activeTab === 'capability'" />
      <benchmark-panel v-else-if="activeTab === 'benchmark'" />
      <self-check-panel
        v-else
        :results="checkResults"
        :elapsed-ms="checkElapsedMs"
        :run-times="checkRunTimes"
        @rerun="runAllChecks" />
    </div>
  </demo-page>
</template>

<script setup>
  import { ref, computed, onMounted } from 'vue'
  import { installIcons } from 'mussel'

  import DemoPage from '../../common/demo-page.vue'
  import { runChecks } from '../table-ex/self-checks/index.js'
  import CapabilityPanel from './capability-panel.vue'
  import BenchmarkPanel from './benchmark-panel.vue'
  import SelfCheckPanel from './self-check-panel.vue'

  import './hub.css'

  installIcons({
    demoGlyphA: 'mu-demo-glyph-a',
    demoGlyphB: 'mu-demo-glyph-b'
  })

  const activeTab = ref('capability')
  const checkResults = ref([])
  const checkElapsedMs = ref(0)
  const checkRunTimes = ref(0)

  const checkSummary = computed(() => {
    if (!checkResults.value.length) return null

    const passed = checkResults.value.filter(item => item.passed).length
    const total = checkResults.value.length

    return { total, passed, failed: total - passed }
  })

  const tabParam = new URLSearchParams(location.search).get('tab')

  if (tabParam === 'benchmark' || tabParam === 'checks' || tabParam === 'capability') {
    activeTab.value = tabParam
  }

  function runAllChecks () {
    const start = performance.now()

    checkResults.value = runChecks()
    checkElapsedMs.value = performance.now() - start
    checkRunTimes.value++
  }

  onMounted(() => {
    runAllChecks()
  })
</script>
