<template>
  <demo-page path="advanced/colors" wide>
    <div ref="lightProbe" class="color-probe mu-light" aria-hidden="true" />
    <div ref="darkProbe" class="color-probe mu-dark" aria-hidden="true" />

    <demo-section
      title="灰阶色板（OKLCH 20 阶）"
      note="基于主色在 OKLCH 感知均匀空间生成 --mu-gray-0 ~ 19；底部色条动态读取亮/暗模式实际映射，点击色块复制变量名"
      wide>
      <div class="gray-grid">
        <button
          v-for="item in graySwatches"
          :key="item.index"
          type="button"
          class="gray-swatch"
          :style="{
            backgroundColor: `var(--mu-gray-${item.index})`,
            color: item.onDark ? '#fff' : '#000'
          }"
          :title="`点击复制 --mu-gray-${item.index}（${item.hex}）`"
          @click="copyText(`--mu-gray-${item.index}`)">
          <span class="gray-swatch__idx">g{{ item.index }}</span>
          <span class="gray-swatch__hex">{{ item.hex }}</span>
          <span v-if="item.roles.length" class="gray-swatch__bars">
            <span
              v-for="role in item.roles"
              :key="role"
              class="gray-swatch__bar"
              :class="`gray-swatch__bar--${role}`" />
          </span>
        </button>
      </div>
      <div class="color-legend">
        <span class="color-legend__item">
          <span class="color-legend__dot gray-swatch__bar--text" />文本色
        </span>
        <span class="color-legend__item">
          <span class="color-legend__dot gray-swatch__bar--border" />边框色
        </span>
        <span class="color-legend__item">
          <span class="color-legend__dot gray-swatch__bar--bg" />背景色
        </span>
        <span class="color-legend__item color-legend__tip">
          当前标记基于：{{ isDark ? '暗色' : '亮色' }}映射
        </span>
        <span v-if="copiedText" class="color-legend__copied">已复制 {{ copiedText }}</span>
      </div>
    </demo-section>

    <demo-section
      title="亮 / 暗中性语义令牌与对比度"
      note="两栏分别固定在 .mu-light 与 .mu-dark 作用域内，所有色值与 WCAG 对比度均实时读取计算样式"
      wide>
      <div class="mode-grid">
        <div
          v-for="panel in modePanels"
          :key="panel.mode"
          class="mode-panel"
          :class="panel.mode === 'dark' ? 'mu-dark' : 'mu-light'">
          <div class="mode-panel__head">
            <h5>{{ panel.title }}</h5>
            <code>{{ panel.mode === 'dark' ? '.mu-dark' : '.mu-light' }}</code>
          </div>

          <div class="token-group">
            <div class="token-group__title">
              文本色（CR vs normal / fill）
            </div>
            <div v-for="row in panel.texts" :key="row.name" class="token-row">
              <code class="token-row__name">--mu-{{ row.name }}</code>
              <span class="token-row__map">{{ row.mapped }}</span>
              <span class="token-row__sample" :style="{ color: `var(--mu-${row.name})` }">
                示例 Text
              </span>
              <span class="token-row__hex">{{ row.hex }}</span>
              <span class="token-row__cr" :class="crLevelClass(row.crNormal)">
                {{ row.crNormal }} / {{ row.crFill }}
              </span>
            </div>
          </div>

          <div class="token-group">
            <div class="token-group__title">
              边框色（CR vs normal / overlay）
            </div>
            <div v-for="row in panel.borders" :key="row.name" class="token-row">
              <code class="token-row__name">--mu-{{ row.name }}</code>
              <span class="token-row__map">{{ row.mapped }}</span>
              <span class="token-row__border-wrap">
                <span class="token-row__border-line" :style="{ borderColor: `var(--mu-${row.name})` }" />
              </span>
              <span class="token-row__hex">{{ row.hex }}</span>
              <span class="token-row__cr">
                {{ row.crNormal }} / {{ row.crOverlay }}
              </span>
            </div>
          </div>

          <div class="token-group">
            <div class="token-group__title">
              背景色层级（CR vs normal）
            </div>
            <div class="bg-layers">
              <div
                v-for="bg in panel.bgs"
                :key="bg.name"
                class="bg-layer"
                :style="{ backgroundColor: `var(--mu-${bg.name})` }">
                <span class="bg-layer__name">{{ bg.label }}</span>
                <span class="bg-layer__meta">{{ bg.mapped }}</span>
                <span class="bg-layer__meta">{{ bg.crNormal }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </demo-section>

    <demo-section
      title="组件亮 / 暗实景对照"
      note="同一组真实组件在亮/暗作用域内并排渲染，用于直观检验文本、禁用态、边框与背景层"
      wide>
      <div class="mode-grid">
        <div
          v-for="mode in ['light', 'dark']"
          :key="mode"
          class="mode-panel preview-panel"
          :class="mode === 'dark' ? 'mu-dark' : 'mu-light'">
          <div class="mode-panel__head">
            <h5>{{ mode === 'dark' ? '暗色实景' : '亮色实景' }}</h5>
          </div>

          <div class="preview-row">
            <mu-button caption="默认按钮" />
            <mu-button color="primary" caption="主按钮" />
            <mu-button caption="禁用按钮" disabled />
          </div>

          <div class="preview-row preview-row--inputs">
            <mu-input :model-value="sampleInput" placeholder="请输入内容" />
            <mu-input placeholder="Placeholder 提示" />
            <mu-input :model-value="sampleInput" disabled />
          </div>

          <div class="preview-row">
            <mu-check :model-value="true" label="复选框" />
            <mu-check :model-value="true" label="禁用复选框" disabled />
            <mu-radio :model-value="true" :value="true" label="单选" />
            <mu-radio :model-value="false" :value="true" label="禁用单选" disabled />
          </div>

          <div class="preview-row">
            <mu-segmented
              :model-value="segVal[mode]"
              :options="segOptions"
              @update:model-value="segVal[mode] = $event" />
            <mu-segmented :model-value="'a'" :options="segOptions" disabled />
          </div>

          <div class="preview-overlay">
            <div class="preview-overlay__title">
              Overlay 表面（bg-overlay）
            </div>
            <div class="preview-row">
              <mu-button size="small" caption="弹层按钮" />
              <mu-button size="small" caption="弹层禁用" disabled />
              <span class="preview-divider-label">bg-overlay 内分隔线 ↓</span>
            </div>
            <div class="preview-divider" />
            <div class="preview-list">
              <mu-list-divider label="分组标题（soft）" />
              <mu-list-item label="常规列表项（normal）" />
              <mu-list-item label="禁用列表项（muted）" disabled />
            </div>
          </div>
        </div>
      </div>
    </demo-section>

    <demo-section
      title="运行时主题色切换（setupColors）"
      note="点击预设主色或使用取色器实时调用 setupColors，观察 OKLCH 灰阶在不同极端色相下是否保持对比度稳定"
      vertical>
      <div class="preset-bar">
        <button
          v-for="preset in primaryPresets"
          :key="preset.value"
          type="button"
          class="preset-chip"
          :class="{ 'is-active': activePrimary.toLowerCase() === preset.value.toLowerCase() }"
          @click="applyPrimary(preset.value)">
          <span class="preset-chip__dot" :style="{ backgroundColor: preset.value }" />
          <span>{{ preset.label }}</span>
        </button>
        <mu-color-input
          :model-value="activePrimary"
          class="preset-picker"
          @update:model-value="applyPrimary" />
        <mu-button size="small" caption="重置默认蓝" @click="applyPrimary(DEFAULT_PRIMARY)" />
        <mu-button size="small" button-style="outline" caption="打印 colors 导出" @click="logColors" />
      </div>
      <p class="preset-note">
        当前主色 <code>{{ activePrimary }}</code>，
        <code>--mu-gray-10</code> = <code>{{ graySwatches[10]?.hex }}</code>，
        <code>--mu-gray-19</code> = <code>{{ graySwatches[19]?.hex }}</code>。
        全局亮暗切换请使用右上角开关（<code>.mu-dark</code>）。
      </p>
    </demo-section>

    <demo-section
      title="基础色与半透明变体"
      note="root.scss 为 gray 与 12 个基础色相暴露实色（--mu-<name>）及半透明变体（--mu-<name>-translucent）"
      wide>
      <div class="base-grid">
        <div
          v-for="item in baseSwatches"
          :key="item.name"
          class="base-card">
          <button
            type="button"
            class="base-card__solid"
            :style="{
              backgroundColor: `var(--mu-${item.name})`,
              color: item.onDark ? '#fff' : '#000'
            }"
            @click="copyText(`--mu-${item.name}`)">
            <span>{{ item.name }}</span>
            <span class="base-card__hex">{{ item.hex }}</span>
          </button>
          <button
            type="button"
            class="base-card__trans"
            :style="{
              backgroundColor: `var(--mu-${item.name}-translucent)`,
              color: `var(--mu-${item.name})`
            }"
            @click="copyText(`--mu-${item.name}-translucent`)">
            translucent
          </button>
        </div>
      </div>
    </demo-section>

    <demo-section
      title="语义彩色色阶"
      note="5 个语义色（primary / secondary / success / warning / danger）各导出 -color-0 ~ 9、faint 与 translucent 变体"
      wide>
      <div class="sem-scale">
        <div v-for="group in semanticScaleGroups" :key="group.name" class="sem-scale__row">
          <div class="sem-scale__label">
            <strong>{{ group.name }}</strong>
            <span>{{ group.baseHex }}</span>
          </div>
          <div class="sem-scale__cells">
            <button
              v-for="cell in group.cells"
              :key="cell.token"
              type="button"
              class="sem-cell"
              :style="{
                backgroundColor: `var(${cell.token})`,
                color: cell.fg
              }"
              :title="`点击复制 ${cell.token}（${cell.hex}）`"
              @click="copyText(cell.token)">
              <span>{{ cell.label }}</span>
              <span class="sem-cell__hex">{{ cell.hex }}</span>
            </button>
          </div>
        </div>
      </div>
    </demo-section>
  </demo-page>
</template>

<script setup>
  import { ref, reactive, computed, inject, onMounted, onBeforeUnmount, nextTick } from 'vue'
  import { colors } from 'mussel'

  import DemoPage from '../../common/demo-page.vue'
  import DemoSection from '../../common/demo-section.vue'

  const DEFAULT_PRIMARY = '#1c7ed6'
  const BASE_NAMES = [
    'gray',
    'red', 'pink', 'grape', 'violet', 'indigo', 'blue',
    'cyan', 'teal', 'green', 'lime', 'yellow', 'orange'
  ]
  const SEMANTIC_NAMES = ['primary', 'secondary', 'success', 'warning', 'danger']

  const TEXT_VARS = [
    'text-color-strong',
    'text-color-normal',
    'text-color-subtle',
    'text-color-soft',
    'text-color-muted'
  ]
  const BORDER_VARS = ['border-color-strong', 'border-color-normal', 'border-color-soft']
  const BG_VARS = [
    { name: 'bg-normal', label: 'normal' },
    { name: 'bg-stripe', label: 'stripe' },
    { name: 'bg-fill', label: 'fill' },
    { name: 'bg-overlay', label: 'overlay' },
    { name: 'bg-muted', label: 'muted', alpha: '4%' },
    { name: 'bg-strong', label: 'strong', alpha: '8%' },
    { name: 'bg-disabled', label: 'disabled', alpha: '12%' }
  ]

  const primaryPresets = [
    { label: '默认蓝', value: '#1c7ed6' },
    { label: '正红', value: '#ff0000' },
    { label: '琥珀黄', value: '#f59f00' },
    { label: '青绿', value: '#0ca678' },
    { label: '纯灰', value: '#808080' }
  ]

  const segOptions = [
    { label: '日', value: 'a' },
    { label: '周', value: 'b' },
    { label: '月', value: 'c' }
  ]

  const mussel = inject('$mussel', null)
  const lightProbe = ref(null)
  const darkProbe = ref(null)

  const activePrimary = ref(DEFAULT_PRIMARY)
  const sampleInput = ref('示例输入文本')
  const segVal = reactive({ light: 'a', dark: 'a' })
  const isDark = ref(false)
  const copiedText = ref('')
  const snapshotVersion = ref(0)

  let copyTimer = null
  let observer = null

  const snapshot = reactive({
    grays: [],
    base: [],
    sem: [],
    light: { texts: [], borders: [], bgs: [] },
    dark: { texts: [], borders: [], bgs: [] }
  })

  function parseCssColor (raw) {
    if (!raw) return null

    const s = String(raw).trim()

    if (s.startsWith('#')) {
      let h = s.slice(1)

      if (h.length === 3) h = h.split('').map(c => c + c).join('')

      if (h.length !== 6) return null

      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: 1
      }
    }

    const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i.exec(s)

    if (rgb) {
      return {
        r: Math.round(Number(rgb[1])),
        g: Math.round(Number(rgb[2])),
        b: Math.round(Number(rgb[3])),
        a: rgb[4] === undefined ? 1 : Number(rgb[4])
      }
    }

    const srgb = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i.exec(s)

    if (srgb) {
      return {
        r: Math.round(Number(srgb[1]) * 255),
        g: Math.round(Number(srgb[2]) * 255),
        b: Math.round(Number(srgb[3]) * 255),
        a: srgb[4] === undefined ? 1 : Number(srgb[4])
      }
    }

    return null
  }

  function toHex (rgb) {
    if (!rgb) return ''

    return '#' + [rgb.r, rgb.g, rgb.b]
      .map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  }

  function blend (fg, bg) {
    if (!fg) return null

    if (fg.a >= 1 || !bg) return fg

    const a = fg.a

    return {
      r: fg.r * a + bg.r * (1 - a),
      g: fg.g * a + bg.g * (1 - a),
      b: fg.b * a + bg.b * (1 - a),
      a: 1
    }
  }

  function luminance (rgb) {
    if (!rgb) return 0

    const lin = v => {
      const n = v / 255

      return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4)
    }

    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b)
  }

  function contrastRatio (c1, c2) {
    if (!c1 || !c2) return '—'

    const l1 = luminance(c1)
    const l2 = luminance(c2)

    return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2)
  }

  function readVar (style, name) {
    return style.getPropertyValue(name).trim()
  }

  function findGrayIndex (hex, grayHexMap) {
    const idx = grayHexMap.get(hex)

    return idx === undefined ? null : idx
  }

  function readPanelData (el, grayHexMap) {
    const style = getComputedStyle(el)
    const bgNormRgb = parseCssColor(readVar(style, '--mu-bg-normal'))
    const bgFillRgb = blend(parseCssColor(readVar(style, '--mu-bg-fill')), bgNormRgb)
    const bgOvlRgb = blend(parseCssColor(readVar(style, '--mu-bg-overlay')), bgNormRgb)

    const resolveMap = (hex, fallback) => {
      const idx = findGrayIndex(hex, grayHexMap)

      return idx === null ? fallback : `g${idx}`
    }

    const texts = TEXT_VARS.map(name => {
      const rgb = parseCssColor(readVar(style, `--mu-${name}`))
      const hex = toHex(rgb)

      return {
        name,
        hex,
        mapped: resolveMap(hex, hex),
        crNormal: contrastRatio(rgb, bgNormRgb),
        crFill: contrastRatio(rgb, bgFillRgb)
      }
    })

    const borders = BORDER_VARS.map(name => {
      const rgb = parseCssColor(readVar(style, `--mu-${name}`))
      const hex = toHex(rgb)

      return {
        name,
        hex,
        mapped: resolveMap(hex, hex),
        crNormal: contrastRatio(rgb, bgNormRgb),
        crOverlay: contrastRatio(rgb, bgOvlRgb)
      }
    })

    const bgs = BG_VARS.map(item => {
      const rawRgb = parseCssColor(readVar(style, `--mu-${item.name}`))
      const compRgb = blend(rawRgb, bgNormRgb)
      const hex = toHex(compRgb)

      const mapped = item.alpha
        ? `α ${item.alpha}`
        : (item.name === 'bg-normal' && hex === '#ffffff' ? '#fff' : resolveMap(hex, hex))

      return {
        ...item,
        hex,
        mapped,
        crNormal: contrastRatio(compRgb, bgNormRgb)
      }
    })

    return { texts, borders, bgs }
  }

  function refreshSnapshot () {
    const root = document.querySelector('.mu-root') || document.body
    const rootStyle = getComputedStyle(root)

    isDark.value = root.classList.contains('mu-dark')

    const grayHexMap = new Map()
    const grays = []

    for (let i = 0; i < 20; i++) {
      const rgb = parseCssColor(readVar(rootStyle, `--mu-gray-${i}`))
      const hex = toHex(rgb)

      if (hex && !grayHexMap.has(hex)) grayHexMap.set(hex, i)

      grays.push({ index: i, hex, onDark: luminance(rgb) < 0.179 })
    }

    snapshot.grays = grays

    if (lightProbe.value) snapshot.light = readPanelData(lightProbe.value, grayHexMap)

    if (darkProbe.value) snapshot.dark = readPanelData(darkProbe.value, grayHexMap)

    snapshot.base = BASE_NAMES.map(name => {
      const rgb = parseCssColor(readVar(rootStyle, `--mu-${name}`))

      return { name, hex: toHex(rgb), onDark: luminance(rgb) < 0.179 }
    })

    snapshot.sem = SEMANTIC_NAMES.map(name => {
      const baseHex = toHex(parseCssColor(readVar(rootStyle, `--mu-${name}-color`)))
      const cells = Array.from({ length: 10 }, (_, i) => {
        const token = `--mu-${name}-color-${i}`
        const rgb = parseCssColor(readVar(rootStyle, token))

        return {
          token,
          label: String(i),
          hex: toHex(rgb),
          fg: luminance(rgb) < 0.179 ? '#fff' : '#000'
        }
      })

      const faintToken = `--mu-${name}-faint`
      const faintRgb = parseCssColor(readVar(rootStyle, faintToken))

      cells.push({
        token: faintToken,
        label: 'faint',
        hex: toHex(faintRgb),
        fg: 'var(--mu-text-color-normal)'
      })

      cells.push({
        token: `--mu-${name}-translucent`,
        label: 'alpha',
        hex: isDark.value ? '20%' : '10%',
        fg: `var(--mu-${name}-color)`
      })

      return { name, baseHex, cells }
    })

    snapshotVersion.value++
  }

  const graySwatches = computed(() => {
    void snapshotVersion.value

    const activePanel = isDark.value ? snapshot.dark : snapshot.light
    const roleMap = new Map()

    const mark = (mapped, role) => {
      if (!mapped || !mapped.startsWith('g')) return

      const idx = Number(mapped.slice(1))

      if (!Number.isInteger(idx)) return

      const list = roleMap.get(idx) || []

      if (!list.includes(role)) list.push(role)

      roleMap.set(idx, list)
    }

    activePanel.texts.forEach(item => mark(item.mapped, 'text'))
    activePanel.borders.forEach(item => mark(item.mapped, 'border'))
    activePanel.bgs.forEach(item => mark(item.mapped, 'bg'))

    return snapshot.grays.map(item => ({
      ...item,
      roles: roleMap.get(item.index) || []
    }))
  })

  const modePanels = computed(() => [
    { mode: 'light', title: '亮色模式', ...snapshot.light },
    { mode: 'dark', title: '暗色模式', ...snapshot.dark }
  ])

  const baseSwatches = computed(() => snapshot.base)
  const semanticScaleGroups = computed(() => snapshot.sem)

  function crLevelClass (val) {
    const num = Number(val)

    if (!Number.isFinite(num)) return ''

    if (num >= 4.5) return 'is-aa'

    if (num >= 3) return 'is-large'

    return 'is-low'
  }

  function applyPrimary (hex) {
    if (!hex) return

    activePrimary.value = hex

    if (mussel?.setupColors) {
      mussel.setupColors({ primary: hex }, document.querySelector('.mu-root') || document.body)
      nextTick(refreshSnapshot)
    }
  }

  function copyText (text) {
    navigator.clipboard?.writeText(text).catch(() => {})
    copiedText.value = text
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copiedText.value = '' }, 1600)
  }

  function logColors () {
    console.log('mussel colors export:', colors)
  }

  onMounted(() => {
    refreshSnapshot()

    const root = document.querySelector('.mu-root') || document.body

    observer = new MutationObserver(() => refreshSnapshot())
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'style'] })
  })

  onBeforeUnmount(() => {
    clearTimeout(copyTimer)
    observer?.disconnect()
  })
</script>

<style>
  .color-probe {
    pointer-events: none;

    position: absolute;

    width: 0;
    height: 0;

    visibility: hidden;
  }

  /* 灰阶网格 */
  .gray-grid {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: var(--mu-base-spacing);
  }

  @media (max-width: 960px) {
    .gray-grid {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }

  .gray-swatch {
    cursor: pointer;

    position: relative;

    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: flex-start;
    justify-content: flex-start;

    height: 68px;
    padding: 8px;
    border: 1px solid var(--mu-border-color-soft);
    border-radius: var(--mu-radius-control);

    font-family: var(--mu-font-mono);
    text-align: left;
  }

  .gray-swatch:hover {
    outline: 2px solid var(--mu-primary-color);
    outline-offset: 1px;
  }

  .gray-swatch__idx {
    font-size: var(--mu-font-size-small);
    font-weight: 600;
  }

  .gray-swatch__hex {
    font-size: 11px;
    opacity: 0.85;
  }

  .gray-swatch__bars {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;

    display: flex;

    height: 4px;
  }

  .gray-swatch__bar {
    flex: 1;
  }

  .gray-swatch__bar--text {
    background: var(--mu-success-color);
  }

  .gray-swatch__bar--border {
    background: var(--mu-warning-color);
  }

  .gray-swatch__bar--bg {
    background: var(--mu-primary-color);
  }

  .color-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: center;

    margin-top: 12px;

    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-subtle);
  }

  .color-legend__item {
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }

  .color-legend__dot {
    width: 14px;
    height: 4px;
    border-radius: 2px;
  }

  .color-legend__tip {
    color: var(--mu-text-color-soft);
  }

  .color-legend__copied {
    margin-left: auto;
    font-family: var(--mu-font-mono);
    color: var(--mu-primary-color);
  }

  /* 亮/暗双栏 */
  .mode-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  @media (max-width: 960px) {
    .mode-grid {
      grid-template-columns: 1fr;
    }
  }

  .mode-panel {
    display: flex;
    flex-direction: column;
    gap: 16px;

    padding: 16px;
    border: 1px solid var(--mu-border-color-soft);
    border-radius: var(--mu-radius-panel);

    color: var(--mu-text-color-normal);

    background: var(--mu-bg-normal);
  }

  .mode-panel__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .mode-panel__head h5 {
    margin: 0;
    font-size: var(--mu-font-size-normal);
    font-weight: 600;
    color: var(--mu-text-color-strong);
  }

  .mode-panel__head code {
    padding: 2px 6px;
    border-radius: var(--mu-radius-control);

    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-subtle);

    background: var(--mu-bg-fill);
  }

  .token-group__title {
    margin-bottom: 8px;
    font-size: var(--mu-font-size-small);
    font-weight: 500;
    color: var(--mu-text-color-subtle);
  }

  .token-row {
    display: grid;
    grid-template-columns: 148px 36px 1fr 68px 86px;
    gap: 8px;
    align-items: center;

    padding: 5px 0;
    border-bottom: 1px solid var(--mu-border-color-soft);

    font-size: var(--mu-font-size-small);
  }

  .token-row:last-child {
    border-bottom: none;
  }

  .token-row__name {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-normal);
  }

  .token-row__map {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-soft);
  }

  .token-row__sample {
    font-weight: 500;
  }

  .token-row__border-wrap {
    display: flex;
    align-items: center;
    height: 16px;
  }

  .token-row__border-line {
    width: 100%;
    border-top: 2px solid;
  }

  .token-row__hex {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-soft);
    text-align: right;
  }

  .token-row__cr {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-subtle);
    text-align: right;
  }

  .token-row__cr.is-aa {
    color: var(--mu-success-color);
  }

  .token-row__cr.is-large {
    color: var(--mu-warning-color);
  }

  .token-row__cr.is-low {
    color: var(--mu-text-color-soft);
  }

  .bg-layers {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
    gap: 8px;
  }

  .bg-layer {
    display: flex;
    flex-direction: column;
    gap: 2px;

    padding: 8px;
    border: 1px solid var(--mu-border-color-soft);
    border-radius: var(--mu-radius-control);

    color: var(--mu-text-color-normal);
  }

  .bg-layer__name {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    font-weight: 500;
  }

  .bg-layer__meta {
    font-family: var(--mu-font-mono);
    font-size: 10px;
    color: var(--mu-text-color-soft);
  }

  /* 实景对照 */
  .preview-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .preview-row--inputs .mu-input {
    flex: 1 1 140px;
    width: auto;
  }

  .preview-overlay {
    display: flex;
    flex-direction: column;
    gap: 10px;

    padding: 12px;
    border-radius: var(--mu-radius-panel);

    background: var(--mu-bg-overlay);
    box-shadow: var(--mu-shadow-popup);
  }

  .preview-overlay__title {
    font-size: var(--mu-font-size-small);
    font-weight: 500;
    color: var(--mu-text-color-subtle);
  }

  .preview-divider-label {
    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-soft);
  }

  .preview-divider {
    border-top: 1px solid var(--mu-border-color-soft);
  }

  /* 主题色预设 */
  .preset-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .preset-chip {
    cursor: pointer;

    display: inline-flex;
    gap: 6px;
    align-items: center;

    height: var(--mu-control-height-small);
    padding: 0 10px;
    border: 1px solid var(--mu-border-color-normal);
    border-radius: var(--mu-radius-control);

    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-normal);

    background: var(--mu-bg-normal);
  }

  .preset-chip:hover {
    border-color: var(--mu-primary-color);
  }

  .preset-chip.is-active {
    border-color: var(--mu-primary-color);
    color: var(--mu-primary-color);
    background: var(--mu-primary-faint);
  }

  .preset-chip__dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }

  .preset-picker {
    width: 128px;
  }

  .preset-note {
    margin: 0;
    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-subtle);
  }

  .preset-note code {
    padding: 1px 4px;
    border-radius: 3px;
    font-family: var(--mu-font-mono);
    background: var(--mu-bg-fill);
  }

  /* 基础色 */
  .base-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 10px;
  }

  .base-card {
    overflow: hidden;
    display: flex;
    flex-direction: column;

    border: 1px solid var(--mu-border-color-soft);
    border-radius: var(--mu-radius-control);
  }

  .base-card__solid,
  .base-card__trans {
    cursor: pointer;
    border: none;
    font-family: var(--mu-font-mono);
  }

  .base-card__solid {
    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: flex-start;

    padding: 10px;

    font-size: var(--mu-font-size-small);
    font-weight: 500;
  }

  .base-card__hex {
    font-size: 10px;
    opacity: 0.85;
  }

  .base-card__trans {
    padding: 6px 10px;
    font-size: 11px;
    text-align: left;
  }

  /* 语义彩色色阶 */
  .sem-scale {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .sem-scale__row {
    display: grid;
    grid-template-columns: 92px 1fr;
    gap: 12px;
    align-items: center;
  }

  @media (max-width: 960px) {
    .sem-scale__row {
      grid-template-columns: 1fr;
      gap: 6px;
    }
  }

  .sem-scale__label {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--mu-font-size-small);
  }

  .sem-scale__label strong {
    color: var(--mu-text-color-normal);
  }

  .sem-scale__label span {
    font-family: var(--mu-font-mono);
    font-size: 11px;
    color: var(--mu-text-color-soft);
  }

  .sem-scale__cells {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 4px;
  }

  @media (max-width: 960px) {
    .sem-scale__cells {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
  }

  .sem-cell {
    cursor: pointer;

    display: flex;
    flex-direction: column;
    gap: 2px;
    align-items: center;
    justify-content: center;

    height: 48px;
    padding: 4px;
    border: 1px solid var(--mu-border-color-soft);
    border-radius: var(--mu-radius-control);

    font-family: var(--mu-font-mono);
    font-size: 11px;
    font-weight: 500;
  }

  .sem-cell:hover {
    outline: 2px solid var(--mu-primary-color);
    outline-offset: 1px;
  }

  .sem-cell__hex {
    font-size: 9px;
    opacity: 0.85;
  }
</style>
