import { isString } from '@/utils/type'
import { ColumnTypes } from '../../column-types'

// ex 独占列类型元数据（未在 column-types 注册，如 progress）
const EX_ONLY_COLUMN_META = {
  progress: {
    canvasOnly: true,
    graphic: true,
    editable: false,
    copyable: false,
    canvasKind: 'progress'
  }
}

export function columnTypeMetaOf (type) {
  if (!isString(type)) return type || null

  return EX_ONLY_COLUMN_META[type] || ColumnTypes[type] || null
}

function collectTypeNames (predicate) {
  const names = []

  for (const [name, meta] of Object.entries(ColumnTypes)) {
    if (predicate(meta)) names.push(name)
  }

  for (const [name, meta] of Object.entries(EX_ONLY_COLUMN_META)) {
    if (predicate(meta)) names.push(name)
  }

  return names
}

export const NON_EDITABLE_TYPES = collectTypeNames(meta => meta?.editable === false)

export const CELL_COPY_EXCLUDED_TYPES = collectTypeNames(meta => meta?.copyable === false)

export function isCanvasOnlyType (type) {
  return Boolean(isString(type) && EX_ONLY_COLUMN_META[type]?.canvasOnly)
}

export function isGraphicColumnType (type) {
  return Boolean(isString(type) && columnTypeMetaOf(type)?.graphic === true)
}

export function isTreeExcludedType (type) {
  return Boolean(isString(type) && columnTypeMetaOf(type)?.treeExcluded === true)
}
