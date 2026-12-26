import { isString } from './type.js'

const RGB_MAX = 255
const HUE_MAX = 360
const SV_MAX = 100

export function normalizeHex (input) {
  if (!input) return null

  let s = String(input).trim().replace(/^#/, '')

  if (/^[0-9a-f]{3}$/i.test(s)) {
    s = s.split('').map(c => c + c).join('')
  }

  if (!/^[0-9a-f]{6}$/i.test(s)) return null

  return '#' + s.toUpperCase()
}

function hex2rgb (hex) {
  const result = /^#?([a-f\d]{1,2})([a-f\d]{1,2})([a-f\d]{1,2})$/i.exec(hex)

  return result
    ? {
        r: parseInt((result[1] + result[1]).slice(0, 2), 16),
        g: parseInt((result[2] + result[2]).slice(0, 2), 16),
        b: parseInt((result[3] + result[3]).slice(0, 2), 16)
      }
    : null
}

function rgb2hex (rgb) {
  let { r, g, b } = rgb

  r = Math.round(r).toString(16)
  g = Math.round(g).toString(16)
  b = Math.round(b).toString(16)

  r = r.length === 1 ? '0' + r : r
  g = g.length === 1 ? '0' + g : g
  b = b.length === 1 ? '0' + b : b

  return '#' + r + g + b
}

export function rgb2hsv (rgb) {
  let { r, g, b } = rgb

  // convert [0,255] => [0,1]
  r = (r === RGB_MAX) ? 1 : (r % RGB_MAX / parseFloat(RGB_MAX))
  g = (g === RGB_MAX) ? 1 : (g % RGB_MAX / parseFloat(RGB_MAX))
  b = (b === RGB_MAX) ? 1 : (b % RGB_MAX / parseFloat(RGB_MAX))

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min

  const v = max
  const s = max === 0 ? 0 : d / max

  const h = max === min
    ? 0
    : (
        max === r
          ? (g - b) / d + (g < b ? 6 : 0)
          : (max === g ? (b - r) / d + 2 : (r - g) / d + 4)
      ) / 6

  return {
    h: Math.round(h * HUE_MAX),
    s: Math.round(s * SV_MAX),
    v: Math.round(v * SV_MAX)
  }
}

function hsv2rgb (hsv) {
  let { h, s, v } = hsv

  h = (h % 360 + 360) % 360 // normalize angle
  h = (h === HUE_MAX) ? 1 : (h % HUE_MAX / parseFloat(HUE_MAX) * 6)
  s = (s === SV_MAX) ? 1 : (s % SV_MAX / parseFloat(SV_MAX))
  v = (v === SV_MAX) ? 1 : (v % SV_MAX / parseFloat(SV_MAX))

  const i = Math.floor(h)
  const f = h - i
  const p = v * (1 - s)
  const q = v * (1 - f * s)
  const t = v * (1 - (1 - f) * s)
  const mod = i % 6
  const r = [v, q, p, p, t, v][mod]
  const g = [t, v, v, q, p, p][mod]
  const b = [p, p, t, v, v, q][mod]

  return {
    r: Math.floor(r * RGB_MAX),
    g: Math.floor(g * RGB_MAX),
    b: Math.floor(b * RGB_MAX)
  }
}

export function hsv2hex (hsv) {
  return rgb2hex(hsv2rgb(hsv))
}

export function str2rgba (color, alpha = 1) {
  if (!isString(color)) return

  // eslint-disable-next-line max-len
  const pattern = /^(?:rgb\((?<r>\d+),\s*(?<g>\d+),\s*(?<b>\d+)\))|(?:rgba\((?<ra>\d+),\s*(?<ga>\d+),\s*(?<ba>\d+),\s*(?<a>(?:0?\.\d+)|0|1)\))$/i
  const result = pattern.exec(color)?.groups || hex2rgb(color)

  if (result) {
    let {
      r = result.ra,
      g = result.ga,
      b = result.ba,
      a = alpha
    } = result

    r = Math.max(0, Math.min(r, 255))
    g = Math.max(0, Math.min(g, 255))
    b = Math.max(0, Math.min(b, 255))
    a = Math.max(0, Math.min(a, 1))

    return { r, g, b, a }
  }
}

export function rgba2str (rgba) {
  const { r, g, b, a } = rgba

  return isNaN(a) || a < 0 || a >= 1
    ? `rgb(${r}, ${g}, ${b})`
    : `rgba(${r}, ${g}, ${b}, ${a})`
}

export function mix (color1, color2, weight = 0.5) {
  const rgba1 = str2rgba(color1)
  const rgba2 = str2rgba(color2)

  if (rgba1 && rgba2) {
    const w = 2 * weight - 1
    const a = rgba1.a - rgba2.a

    const w1 = (((w * a === -1) ? w : (w + a) / (1 + w * a)) + 1) / 2
    const w2 = 1 - w1

    return rgba2str({
      r: w1 * rgba1.r + w2 * rgba2.r,
      g: w1 * rgba1.g + w2 * rgba2.g,
      b: w1 * rgba1.b + w2 * rgba2.b,
      a: rgba1.a * weight + rgba2.a * (1 - weight)
    })
  }
}

export function setAlpha (color, alpha = 1) {
  const rgb = str2rgba(color)

  return rgb && rgba2str({ ...rgb, a: alpha })
}

export function isBright (color, threshold = 0.179) {
  const rgb = str2rgba(color)

  if (!rgb) return

  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(v => {
    v /= 255

    return v <= 0.03928
      ? v / 12.92
      : Math.pow((v + 0.055) / 1.055, 2.4)
  })

  return (0.2126 * r + 0.7152 * g + 0.0722 * b) > threshold
}

/*
 * These functions are adapted from [@ant-design/colors],
 * available at [https://github.com/ant-design/ant-design-colors].
 */

const HUE_STEP = 2
const SATURATION_STEP_1 = 16
const SATURATION_STEP_2 = 5
const BRIGHTNESS_STEP_1 = 5
const BRIGHTNESS_STEP_2 = 15

const LIGHT_COLOR_COUNT = 5
const DARK_COLOR_COUNT = 4

function calcHue ({ h }, distance, light) {
  const hue = h >= 60 && h <= 240
    ? (light ? h - HUE_STEP * distance : h + HUE_STEP * distance)
    : (light ? h + HUE_STEP * distance : h - HUE_STEP * distance)

  return (hue + 360) % 360
}

function calcSaturation ({ h, s }, distance, light) {
  return h === 0 && s === 0
    ? s
    : Math.min(
      Math.max(
        light
          ? (s - SATURATION_STEP_1 * distance)
          : (
              distance === DARK_COLOR_COUNT
                ? s + SATURATION_STEP_1
                : s + SATURATION_STEP_2 * distance
            ),
        6
      ),
      light && distance === LIGHT_COLOR_COUNT ? 10 : 100
    )
}

function calcValue ({ v }, distance, light) {
  return Math.min(
    light
      ? v + BRIGHTNESS_STEP_1 * distance
      : v - BRIGHTNESS_STEP_2 * distance,
    100
  )
}

export function generatePalette (color) {
  const rgb = str2rgba(color)

  if (!rgb) return

  const hsv = rgb2hsv(rgb)
  const palette = []

  for (let i = 1; i <= 10; i++) {
    const light = i < 6
    const distance = light ? 6 - i : i - 6

    palette.push(
      distance
        ? hsv2hex({
          h: calcHue(hsv, distance, light),
          s: calcSaturation(hsv, distance, light),
          v: calcValue(hsv, distance, light)
        })
        : color // distance=0 时直接返回原始颜色，避免精度损失
    )
  }

  return palette
}

export function generateAdjacentColors (color, distance = 1) {
  const rgb = str2rgba(color)

  if (!rgb) return

  distance = Math.min(Math.max(distance, 1), 5)

  const hsv = rgb2hsv(rgb)

  return {
    color,
    light: hsv2hex({
      h: calcHue(hsv, distance, true),
      s: calcSaturation(hsv, distance, true),
      v: calcValue(hsv, distance, true)
    }),
    dark: hsv2hex({
      h: calcHue(hsv, distance),
      s: calcSaturation(hsv, distance),
      v: calcValue(hsv, distance)
    })
  }
}

export function generateAccentColor (primaryColor) {
  const rgb = str2rgba(primaryColor)

  if (!rgb) return

  const hsv = rgb2hsv(rgb)

  return hsv2hex({
    h: (hsv.h + 123) % 360,
    s: Math.max(0, hsv.s - 10),
    v: Math.max(0, hsv.v - 11)
  })
}

function srgbToLinear (c) {
  c /= RGB_MAX

  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function linearToSrgb (c) {
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055

  return Math.round(Math.max(0, Math.min(1, v)) * RGB_MAX)
}

function rgbToOklch ({ r, g, b }) {
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
  const bk = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s

  return {
    L,
    C: Math.hypot(a, bk),
    H: (Math.atan2(bk, a) * 180 / Math.PI + HUE_MAX) % HUE_MAX
  }
}

function oklchToRgb ({ L, C, H }) {
  const rad = H * Math.PI / 180
  const a = C * Math.cos(rad)
  const b = C * Math.sin(rad)

  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3

  return {
    r: linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  }
}

/**
 * 基于 OKLCH 感知均匀空间生成中性色板（灰度色板）
 * @param {string} baseColor - 基础颜色，其色相与色度用于给灰色注入克制的色温
 * @param {Object} [options={}] - 配置选项
 * @param {number} [options.count=10] - 色板级数
 * @param {number} [options.minL=0.16] - 最暗端 OKLCH 明度
 * @param {number} [options.maxL=0.975] - 最亮端 OKLCH 明度
 * @param {number} [options.densityFactor=1] - 分布指数：<1 深色密集，=1 均匀，>1 浅色密集
 * @param {number} [options.chromaRatio=0.08] - 色度继承比例
 * @param {number} [options.maxChroma=0.012] - 峰值色度上限，防止高饱和主色污染灰阶
 * @param {number} [options.hueShift=0] - 色相偏移（度数）
 * @returns {string[]|undefined} 颜色数组（hex 格式）
 */
export function generateNeutralPalette (baseColor, options = {}) {
  const rgb = str2rgba(baseColor)

  if (!rgb) return

  const {
    count = 10,
    minL = 0.16,
    maxL = 0.975,
    densityFactor = 1,
    chromaRatio = 0.08,
    maxChroma = 0.012,
    hueShift = 0
  } = options

  const base = rgbToOklch(rgb)
  const peakChroma = base.C < 0.005 ? 0 : Math.min(base.C * chromaRatio, maxChroma)
  const hue = (base.H + hueShift + HUE_MAX) % HUE_MAX
  const palette = []

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1)
    const L = maxL - (maxL - minL) * Math.pow(t, densityFactor)

    // 两端收口、中段饱满，避免极浅/极深灰带出明显杂色
    const C = peakChroma * (Math.sin(Math.PI * t) * 0.8 + 0.2)

    palette.push(rgb2hex(oklchToRgb({ L, C, H: hue })))
  }

  return palette
}
