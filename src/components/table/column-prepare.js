import { ensureFn } from '@/utils/type'
import { resolveColumnType } from './column-types'

/**
 * base 与 ex 共用的列准备基础字段。
 * 硬约束：type.compile 入参恒为用户原始列，严禁改为传入准备后的包装列。
 */
export function prepareColumnBase (column, { genColumnKey, dom = false } = {}) {
  const type = resolveColumnType(column.type)
  const { align = type.align } = column

  const col = {
    ...column,
    _raw: column,
    _align: align ?? 'left',
    _text: ensureFn(column.text),
    _value: ensureFn(column.value),
    _title: ensureFn(column.title),
    _render: type.compile ? type.compile(column, dom) : (type.render || type)
  }

  if (genColumnKey) col._key = column.key ?? genColumnKey(column)

  return { col, type }
}
