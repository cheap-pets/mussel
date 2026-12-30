import { ensureFn } from '@/utils/type'
import { ListColumn } from './list'

// link 列兼容壳：构造 list 语义列对象后委托 ListColumn.compile（无自有渲染逻辑）；
// col.type 保持 'link'（注册表层转换，canvas 侧 type 字符串分发无感）。
// 兼容映射：danger:true → color 'danger'，disabled 原样保留，link 对象既有
// color 键顺势激活（caption 遗留键不再读取）

function normalizeLinkEntry (el) {
  if (el != null && typeof el === 'object') {
    return el.danger === true ? { ...el, color: el.color ?? 'danger' } : el
  }

  return { label: el }
}

export const LinkColumn = {
  isEntry: true,
  editable: false,
  compile: (column, dom = false) => {
    const { linkOption = {} } = column
    const { max, danger, disabled, class: linkClass, style: linkStyle } = linkOption

    const hasCustomLinks = column.links != null
    const getLinks = hasCustomLinks ? ensureFn(column.links) : null

    // 未传 column.links 时单遍完成值包装与 danger → color 映射
    const listItems = (record, value) => {
      if (hasCustomLinks) {
        const links = getLinks(record, value)

        return Array.isArray(links) ? links.map(normalizeLinkEntry) : links
      }

      if (value == null) return

      const source = Array.isArray(value) ? value : [value]

      return source.map(normalizeLinkEntry)
    }

    return ListColumn.compile({
      ...column,
      type: 'list',

      // 列级 link：{...column} 展开后显式覆盖
      link: true,
      _raw: column,
      listOption: {
        max,
        disabled,
        color: danger === true ? 'danger' : undefined,
        class: linkClass,
        style: linkStyle
      },
      listItems
    }, dom)
  }
}
