import { t } from '@/langs'

function padZero (n) {
  return String(n).padStart(2, '0')
}

function genStepValues (step) {
  return Array.from({ length: Math.ceil(60 / step) }, (_, i) => i * step)
}

/**
 * 生成时间轮的可见列；minuteStep / secondStep 为 0 时隐藏对应列。
 */
export function buildTimeColumns ({ minuteStep, secondStep }) {
  return [
    { key: 'hour', label: t('Datetime.HOUR'), values: Array.from({ length: 24 }, (_, i) => i) },
    minuteStep ? { key: 'minute', label: t('Datetime.MINUTE'), values: genStepValues(minuteStep) } : null,
    secondStep ? { key: 'second', label: t('Datetime.SECOND'), values: genStepValues(secondStep) } : null
  ].filter(Boolean)
}

/**
 * 按可见列返回时间格式：'HH' / 'HH:mm' / 'HH:mm:ss'。
 */
export function toTimeFormat (columns) {
  const keys = columns.map(col => col.key)

  return keys.includes('second')
    ? 'HH:mm:ss'
    : keys.includes('minute')
      ? 'HH:mm'
      : 'HH'
}

function snap (value, values) {
  const step = values.length > 1 ? values[1] - values[0] : 0
  const snapped = step ? Math.round(value / step) * step : values[0]

  // 上溢时钳位到该列最大值（如步进 15 时 58 → 45，不进位到下一小时）。
  return Math.min(snapped, values[values.length - 1])
}

/**
 * 各可见列取最近步进值，隐藏列补 0，固定返回 'HH:mm:ss' 格式字符串。
 */
export function snapTime (time, columns) {
  const result = { hour: 0, minute: 0, second: 0 }

  columns.forEach(col => {
    result[col.key] = snap(time?.[col.key] ?? 0, col.values)
  })

  return `${padZero(result.hour)}:${padZero(result.minute)}:${padZero(result.second)}`
}
