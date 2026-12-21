import {
  toDateObject,
  toQuarterObject,
  getPrevMonth,
  getNextMonth
} from '@/utils/date'

export function dayKey (obj) {
  return obj.year * 10000 + obj.month * 100 + obj.date
}

export function monthKey (obj) {
  return obj.year * 100 + obj.month
}

export function quarterKey (obj) {
  return obj.year * 4 + obj.quarter
}

export function normalizeBounds (min, max) {
  return {
    min: toDateObject(min),
    max: toDateObject(max)
  }
}

export function normalizeQuarterBounds (min, max) {
  return {
    min: toQuarterObject(min),
    max: toQuarterObject(max)
  }
}

export function getWeekBounds (obj, weekStartsOn = 0) {
  const d = new Date(obj.year, obj.month, obj.date)
  const offset = (d.getDay() - weekStartsOn + 7) % 7
  const start = new Date(obj.year, obj.month, obj.date - offset)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)

  return { start: toDateObject(start), end: toDateObject(end) }
}

export function isDateOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = dayKey(obj)

  return (bounds.min != null && k < dayKey(bounds.min)) ||
    (bounds.max != null && k > dayKey(bounds.max))
}

export function isWeekOutOfRange (weekStart, weekEnd, bounds) {
  if (!weekStart || !weekEnd || !bounds) return false

  return (bounds.min != null && dayKey(weekEnd) < dayKey(bounds.min)) ||
    (bounds.max != null && dayKey(weekStart) > dayKey(bounds.max))
}

export function isMonthOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = monthKey(obj)

  return (bounds.min != null && k < monthKey(bounds.min)) ||
    (bounds.max != null && k > monthKey(bounds.max))
}

export function isQuarterOutOfRange (obj, bounds) {
  if (!obj || !bounds) return false

  const k = quarterKey(obj)

  return (bounds.min != null && k < quarterKey(bounds.min)) ||
    (bounds.max != null && k > quarterKey(bounds.max))
}

export function isYearOutOfRange (year, bounds) {
  if (year == null || !bounds) return false

  return (bounds.min != null && year < bounds.min.year) ||
    (bounds.max != null && year > bounds.max.year)
}

export function isValueOutOfRange (value, type, props) {
  if (!value) return false

  if (type === 'quarter') {
    return isQuarterOutOfRange(
      toQuarterObject(value),
      normalizeQuarterBounds(props.min, props.max)
    )
  }

  const bounds = normalizeBounds(props.min, props.max)

  switch (type) {
    case 'week': {
      const { start, end } = getWeekBounds(value, props.weekStartsOn ?? 0)

      return isWeekOutOfRange(start, end, bounds)
    }

    case 'month':
      return isMonthOutOfRange(value, bounds)

    case 'year':
      return isYearOutOfRange(value.year, bounds)

    default:
      return isDateOutOfRange(value, bounds)
  }
}

// 翻月仅做单侧比较，游标已在区间外时仍允许翻回有效月份。
export function isPrevMonthDisabled (year, month, bounds) {
  return bounds?.min != null && monthKey(getPrevMonth(year, month)) < monthKey(bounds.min)
}

export function isNextMonthDisabled (year, month, bounds) {
  return bounds?.max != null && monthKey(getNextMonth(year, month)) > monthKey(bounds.max)
}

export function clampDate (obj, bounds) {
  const { min, max } = bounds

  if (min && max && dayKey(min) > dayKey(max)) return obj
  if (min && dayKey(obj) < dayKey(min)) return min
  if (max && dayKey(obj) > dayKey(max)) return max

  return obj
}
