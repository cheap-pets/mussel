import { ensureFn } from '@/utils/type'

function isValidTag (tag) {
  return tag.caption != null && tag.caption !== ''
}

export const TagColumn = {
  compile: (column, dom = false) => {
    function valueToTags (record, value) {
      if (value != null) {
        return Array.isArray(value)

          // 对象元素原样保留（可带 caption/color/pill/flat），字符串/数字元素仍包
          // { caption: el }
          ? value.map(el => (el != null && typeof el === 'object' ? el : { caption: el }))
          : [{ caption: value }]
      }
    }

    const { tagOption = {} } = column
    const { max, pill: _pill, flat: _flat, color: _color } = tagOption

    const getTags = ensureFn(column.tags || valueToTags)
    const getItemClass = ensureFn(tagOption.class)
    const getItemStyle = ensureFn(tagOption.style)

    const showTitle = column.title === true

    return ({ record, value, emit }) => {
      const tags = getTags(record, value)?.filter(isValidTag)

      if (!tags?.length) return

      const dotsIndex = max > 0 && tags.length > max ? max - 1 : null

      // canvas 通道：payload 与 dom 通道 events.click 同构（dots 条目 payload 值 '...'）；
      // pill/flat 修饰仅 dom 条目生效，canvas 恒默认 pill 形态（drawTag 固定规格）
      if (!dom) {
        return {
          items: (max ? tags.slice(0, max) : tags).map((tag, idx) => {
            if (idx === dotsIndex) {
              return {
                kind: 'tag',
                text: '...',
                title: showTitle && tags.slice(idx).map(el => el.caption).join('\n\n'),
                onItemClick: () => emit('cell-item-click', { record, column, tag: '...' })
              }
            }

            const { caption, color = _color } = tag

            return {
              kind: 'tag',
              text: caption,
              title: showTitle && caption,
              color: color || null,
              onItemClick: () => emit('cell-item-click', { record, column, tag })
            }
          })
        }
      }

      const _class = getItemClass(record)
      const _style = getItemStyle(record)

      const items = (max ? tags.slice(0, max) : tags).map((tag, idx) => {
        const itemClass = ['mu-tag', _class]

        const item = {
          is: 'span',
          attrs: { class: itemClass, style: _style },
          events: {}
        }

        if (idx === dotsIndex) {
          item.text = tag = '...'
          item.title = showTitle && tags.slice(idx).map(el => el.caption).join('\n\n')
        } else {
          const { caption, pill = _pill, flat = _flat, color = _color } = tag

          item.text = caption
          item.title = showTitle && caption

          const name = color || 'gray'

          itemClass.push(`text-${name}`, `bg-${name}-translucent`)

          if (pill) itemClass.push('mu-tag--pill')
          if (flat) itemClass.push('mu-tag--flat')
        }

        item.events.click =
          () => emit('cell-item-click', { record, column, tag })

        return item
      })

      return {
        class: 'mu-table__tag-cell',
        items
      }
    }
  }
}
