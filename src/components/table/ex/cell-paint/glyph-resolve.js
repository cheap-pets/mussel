/** cls 图标码点解析状态机（drawIconGlyph 字形绘制的支撑模块）
 *
 * 2026-11-21 自 icons/index.js 搬入并改懒触发：原 install 时同步解析（不画 canvas
 * 的应用也全量跑链），现由 drawIconGlyph 首次绘制经 resolveGlyphState ensure。
 * 解析产物（glyph / fontFamily / status）为画布派生数据，外置 WeakMap，icons
 * 注册表项保持 { svg?, cls?, animation?, hash } 纯形态。
 */

import { warn } from '@/utils/warn'

const GLYPH_PENDING = 'pending'
const GLYPH_READY = 'ready'
const GLYPH_FAILED = 'failed'

// 解析状态（icon 注册表项原引用 → { glyph, fontFamily, status }）
const states = new WeakMap()

// 模块级单一隐藏容器（首次懒建、常驻）：canvas fillText 不触发 @font-face 懒加载，
// 解析元素常驻容器使字体加载被自然触发，延迟到字体就绪后统一清理
let glyphContainer = null

// status === 'pending' 的条目（两跳重试调度覆盖全体）
const pendingSet = new Set()

// ready 但字体未就绪的条目（document.fonts.ready 单次统一 flush，tofu 替换重绘）
const fontPendingSet = new Set()

// whenGlyphReady 登记的一次性回调队列（条目 → callbacks）
const readyCallbacks = new Map()

let fontFlushScheduled = false
let retryScheduled = false
let retryHopsLeft = 0

function glyphContainerOf () {
  if (glyphContainer || typeof document === 'undefined' || !document.body) {
    return glyphContainer
  }

  glyphContainer = document.createElement('div')

  glyphContainer.setAttribute('style', 'position:absolute;visibility:hidden;left:-9999px;top:-9999px')
  document.body.appendChild(glyphContainer)

  return glyphContainer
}

function clearGlyphContainer () {
  if (glyphContainer) glyphContainer.textContent = ''
}

// content 解析：去引号 + 兼容两种浏览器记载（实测确认点 1）——computed content
// 返回已解码字符（字面直用）或字面转义 "\e600"（\ + 1–6 位十六进制经
// String.fromCodePoint 逐段解码）；空串/none = 样式表未就绪，返回 ''
function decodeGlyphContent (content) {
  let text = String(content ?? '').trim()

  if (text.length >= 2) {
    const quote = text[0]

    if ((quote === '"' || quote === "'") && text.endsWith(quote)) {
      text = text.slice(1, -1)
    }
  }

  if (!text || text === 'none') return ''

  // 超出 Unicode 上界（如 \ffffff）按无效处理返回 ''，防 fromCodePoint 抛错中断解析链
  return text.includes('\\')
    ? text.replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) => {
      const codePoint = parseInt(hex, 16)

      return codePoint <= 0x10FFFF ? String.fromCodePoint(codePoint) : ''
    })
    : text
}

// 单条目一次解析：content 有效 → ready（字体未就绪记入统一 flush 集）；无效 →
// pending 入重试集。解析元素常驻容器（每次尝试新建，供 getComputedStyle 读取）
function parseGlyphOf (icon, state) {
  const container = glyphContainerOf()

  if (!container) return

  const el = document.createElement('i')

  el.className = icon.cls
  container.appendChild(el)

  const glyph = decodeGlyphContent(getComputedStyle(el, '::before').content)

  if (glyph) {
    state.glyph = glyph
    state.fontFamily = getComputedStyle(el).fontFamily
    state.status = GLYPH_READY

    if (document.fonts && document.fonts.status !== 'loaded') {
      fontPendingSet.add(icon)
      scheduleFontFlush()
    } else {
      clearGlyphContainer()
      flushReady(icon)
    }

    return
  }

  state.status = GLYPH_PENDING
  pendingSet.add(icon)
  scheduleGlyphRetry()
}

// 两跳重试调度（模块级去重，一次调度覆盖全部 pending 条目）：① fonts.ready（样式表
// 未就绪多因 CSS 晚注入）；② 再一帧 rAF 兜底（fonts.ready 先于 icon CSS 注入就绪的
// 场景）；无 FontFaceSet 仅剩 rAF 一跳。两跳后仍失败 → failed + dev warn，不再重试。
// retryScheduled 须保持 true 至链终态（全部成功 / failed 清空）后才复位：执行期间
// parseGlyphOf 失败会重入本函数，若提前复位会使重入绕过去重、重置 retryHopsLeft，
// 两跳预算永不耗尽——fonts.ready 已兑现时为微任务级死循环（页面冻结）
function scheduleGlyphRetry () {
  if (retryScheduled) return

  retryScheduled = true
  retryHopsLeft = document.fonts?.ready ? 2 : 1

  if (document.fonts?.ready) {
    document.fonts.ready.then(runGlyphRetry)
  } else {
    requestAnimationFrame(runGlyphRetry)
  }
}

function runGlyphRetry () {
  retryHopsLeft--

  for (const icon of [...pendingSet]) {
    pendingSet.delete(icon)
    parseGlyphOf(icon, states.get(icon))
  }

  if (!pendingSet.size) {
    retryScheduled = false

    return
  }

  if (retryHopsLeft > 0) {
    requestAnimationFrame(runGlyphRetry)

    return
  }

  // 复位先于 warn：warn 抛错也不阻断后续解析的重试调度
  retryScheduled = false

  for (const icon of pendingSet) {
    states.get(icon).status = GLYPH_FAILED
    readyCallbacks.delete(icon)

    warn({
      component: 'Icon',
      message:
        `Icon class "${icon.cls}" glyph resolve failed: ` +
        'the icon stylesheet may not contain this class.'
    })
  }

  pendingSet.clear()
  clearGlyphContainer()
}

// 字体待就绪统一 flush（模块级单次订阅）：tofu 替换重绘（flush whenGlyphReady 登记
// 回调）+ 常驻解析元素统一清理
function scheduleFontFlush () {
  if (fontFlushScheduled) return

  fontFlushScheduled = true

  document.fonts.ready.then(() => {
    fontFlushScheduled = false
    clearGlyphContainer()

    const flushed = [...fontPendingSet]

    fontPendingSet.clear()

    for (const icon of flushed) flushReady(icon)
  })
}

function flushReady (icon) {
  const queue = readyCallbacks.get(icon)

  if (!queue) return

  readyCallbacks.delete(icon)

  // 回调异常异步暴露：同步抛错会中断 runGlyphRetry / fonts flush 的状态流转
  for (const callback of queue) {
    try {
      callback()
    } catch (error) {
      setTimeout(() => { throw error })
    }
  }
}

/** 就绪回调（绘制侧重绘桥）：pending 条目与字体待就绪条目（ready 但字体未加载，
 *  首绘可能 tofu）登记，解析成功或字体就绪后一次性回调并移除；已就绪（字体加载
 *  完成）/ failed / svg 形态不回调——调用方已分支处理（ready 直接绘、failed 不绘） */
export function whenGlyphReady (icon, callback) {
  if (!icon?.cls || !callback) return

  const state = states.get(icon)

  if (
    state?.status !== GLYPH_PENDING &&
    !(state?.status === GLYPH_READY && fontPendingSet.has(icon))
  ) {
    return
  }

  const queue = readyCallbacks.get(icon)

  if (queue) queue.push(callback)
  else readyCallbacks.set(icon, [callback])
}

/** 纯查询（self-check only：懒解析时机的观测窗口）：返回既有状态对象或
    undefined，不触发解析 */
export function glyphStateOf (icon) {
  return states.get(icon)
}

/** 懒解析入口（drawIconGlyph 每次绘制调用，幂等）：cls 项无状态 → 建状态并同步
    首跳解析（成功即 ready）；svg 项 / 无 cls / SSR 无 DOM 返回 null。运行时
    install 的新项下次绘制自然被发现（绘制期每次查表）；同名重注册产生新对象 →
    重新解析（旧对象状态随 WeakMap 弃用） */
export function resolveGlyphState (icon) {
  if (!icon?.cls || typeof document === 'undefined' || !document.body) return null

  let state = states.get(icon)

  if (!state) {
    state = { glyph: null, fontFamily: null, status: GLYPH_PENDING }
    states.set(icon, state)
    parseGlyphOf(icon, state)
  }

  return state
}
