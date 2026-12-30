import { ensureFn } from '@/utils/type'

// 双通道色形态：dom 落 text-{color} 类，canvas 携带色名（绘制层查 theme.colors）
function createNumberColumn (defaultFormatOption) {
  return {
    align: 'right',
    compile: (column, dom = false) => {
      const { locales = 'zh-CN', color } = column
      const getColor = ensureFn(color)

      const formatOption = {
        ...defaultFormatOption,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        ...column.formatOption
      }

      const formatter = new Intl.NumberFormat(locales, formatOption)

      return ({ record, value }) => {
        const text = formatter.format(value)
        const c = getColor(record, value)

        return dom
          ? { text, class: c ? [`text-${c}`] : null }
          : { text, color: c || null }
      }
    }
  }
}

export const NumberColumn = createNumberColumn({ style: 'decimal' })

export const CurrencyColumn = createNumberColumn({ style: 'currency', currency: 'CNY' })
