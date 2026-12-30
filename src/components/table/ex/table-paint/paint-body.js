/** 分区 1 单元格区域 + 分区 3 固定列 + itemHits 窗口裁剪 */
import { drawCell } from '../cell-paint/cell-painters.js'
import { hasBlankTail } from '../shared/viewport-geometry'
import {
  baseRowBackground,
  rowBackground,
  contentRightXOf,
  recordKeyOf,
  rowsOf,
  viewportColX,
  viewportRowY,
  viewRowsRange,
  isEmptyRange
} from './paint-utils'
import { regionsForRows, spanRegionRect } from '../spans/spans.js'
import { isGridlineMode, paintGridlines } from './paint-gridlines'
import { recordNumberOf } from '../shared/cell-identity'

/** paint 帧结束：按当前可视窗口裁剪 itemHits（窗口外行删除，长滚不增长） */
export function endSpanFrame (itemHits, viewRows, spans) {
  if (!itemHits) return

  // 豁免集 = 与窗口相交的区域锚行：锚行可滚出窗口上方（row < start）而区域
  // 仍部分可见，其条目须保留供点击/悬停命中。按窗口相交计算而非「本帧实际
  // 绘制过的区域」——header 帧/局部脏区帧（hover、选中、单格）不绘制相交区域，
  // 依赖帧内容会把这些条目误删
  const keepRows = new Set()

  for (const region of regionsForRows(spans, viewRows.start, viewRows.end)) {
    keepRows.add(region.row)
  }

  trimItemHits(itemHits, viewRows, keepRows)
}

// —— 分区 1：单元格区域（滚动区与固定区共用，含行背景） ——

function setItemHitGroup (itemHits, row, col, rects) {
  let inner = itemHits.get(row)

  if (!inner) {
    inner = new Map()
    itemHits.set(row, inner)
  }

  inner.set(col, rects)
}

function deleteItemHitGroup (itemHits, row, col) {
  const inner = itemHits.get(row)

  if (!inner?.has(col)) return

  inner.delete(col)

  if (!inner.size) itemHits.delete(row)
}

/** 绘制批次结束按当前可视窗口行 [start, end) 裁剪（窗口外行删除，长滚不增长）；
    keepRows = 与窗口相交的区域锚行（见 endSpanFrame），锚行 < start 的跨行长
    区域条目豁免保留 */
function trimItemHits (itemHits, viewRows, keepRows) {
  const { start, end } = viewRows

  for (const row of itemHits.keys()) {
    if ((row < start || row >= end) && !keepRows.has(row)) itemHits.delete(row)
  }
}

function rowBandEndX (layout, cols, bandToX) {
  const last = cols.to - 1
  const x1 = viewportColX(layout, last) + (layout.colWidths[last] || 0)

  return Math.max(x1, bandToX ?? x1)
}

/** 行背景带绘制：行底色带整宽，斑马/选中底色 cap 至末列右缘视口 x（列内容区右边界），
    cap 掉的延伸区统一补 bgNormal 表格底色——ΣcolWidths < 视口宽时斑马色不出列内容区。
    bandToX 扩展语义见 paintCellRange 头注 */
function paintRowBandBackground (ctx, state, y, x0, bandEnd, rowHeight, bgColor) {
  const capEnd = Math.min(bandEnd, contentRightXOf(state.layout))

  ctx.fillStyle = bgColor
  ctx.fillRect(x0, y, capEnd - x0, rowHeight)

  if (capEnd < bandEnd) {
    ctx.fillStyle = state.theme.bgNormal
    ctx.fillRect(capEnd, y, bandEnd - capEnd, rowHeight)
  }
}

// 表体单行（统一普通与 spans pass ①）：行背景一条矩形覆盖列区间 + 非 span 格内容；
// covered 格清残留 itemHits 组（防浮层下可点），锚格内容由 region pass 统一绘制。
// recordKey 行级按需计算一次复用（选中判定 + 树形列箭头展开判定）
function paintBodyRow (ctx, state, records, r, colEntries, x0, bandEnd, y, W, H) {
  const { layout, spans } = state
  const rowHeight = layout.rowGeometry.heightAt(r)
  const record = records?.[r]
  const needKey = record != null && (state.selectedKey != null || Boolean(state.flatInfo))
  const recordKey = needKey ? recordKeyOf(state, record, r) : null
  const bgColor = state.selectedKey != null && record != null && recordKey === state.selectedKey
    ? state.theme.selectBg
    : baseRowBackground(state, r)

  paintRowBandBackground(ctx, state, y, x0, bandEnd, rowHeight, bgColor)

  if (record == null) return rowHeight

  const recordNumber = recordNumberOf(state.recordsOffset, r)
  const rowKey = state.flatInfo ? recordKey : null
  const coveredRow = spans?.covered.get(r)
  const anchorRow = spans?.anchors.get(r)

  for (let i = 0; i < colEntries.length; i++) {
    const entry = colEntries[i]
    const c = entry.index

    if (coveredRow?.has(c)) {
      if (state.itemHits) deleteItemHitGroup(state.itemHits, r, c)

      continue
    }

    if (anchorRow?.has(c)) continue

    const rect = { x: entry.x, y, width: entry.width, height: rowHeight }

    drawCellClipped(ctx, state, entry.col, record, recordNumber, rect, r, c, rowKey, W, H, null, entry.rightInset)
  }

  return rowHeight
}

// region pass（两遍式第②遍）：遍历与 rows 相交的 region（经 rowRegions 查询，
// 判定 = 区域与 rows 参数相交，不是锚行 ∈ rows；再按 cols 过滤分区——固定列 pass
// 不画滚动区区域、反之亦然）。先以锚行背景色 fillRect 区域包围盒（统一 striped/
// 选中底色），再绘制主格内容：区域矩形 + 区域垂直锚 + 区域末列 rightInset +
// itemHits 收集 + veil 判定。锚行不在 rows/窗口内照常绘制（region pass 存在的
// 意义），窗口外由 clipIfPartial / 脏区 clip 自然裁剪
function paintSpanRegions (ctx, state, records, columns, rows, cols, W, H) {
  const { layout, spans } = state

  for (const region of regionsForRows(spans, rows.from, rows.to)) {
    if (region.colTo <= cols.from || region.colFrom >= cols.to) continue

    const rect = spanRegionRect(layout, region)

    ctx.fillStyle = rowBackground(state, region.row)
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)

    const record = records?.[region.row]
    const col = columns?.[region.col]

    if (record == null || !col) continue

    drawCellClipped(
      ctx,
      state,
      col,
      record,
      recordNumberOf(state.recordsOffset, region.row),
      rect,
      region.row,
      region.col,
      state.flatInfo ? recordKeyOf(state, record, region.row) : null,
      W,
      H,
      { regionHeight: rect.height, rightInset: rightInsetOf(state, region.colTo - 1) }
    )
  }
}

// 单元格区域绘制（滚动区与固定区共用，含行背景）。bandToX：行背景带右缘视口 x
// 下限——滚动区调用点传 layout.stickyWidth（ΣcolWidths < 视口宽时行背景充满至
// 视口右缘）；固定列 pass 不传（带保持固定列区间，防覆盖已绘滚动区内容）。
// 延伸区行底色分口径见 paintRowBandBackground。
// spans 非 null 走两遍式：①全行背景 + 非 span 格内容 → ②region pass 区域底色 +
// 主格内容——三段式背景顺序保证区域底色不被下方行背景带重盖
export function paintCellRange (ctx, state, rows, cols, bandToX) {
  if (isEmptyRange(rows) || isEmptyRange(cols)) return

  const { layout, columns } = state
  const records = rowsOf(state)
  const W = layout.stickyWidth
  const H = layout.stickyHeight
  const x0 = viewportColX(layout, cols.from)
  const bandEnd = rowBandEndX(layout, cols, bandToX)
  const blankTail = hasBlankTail(layout)
  const showColLines = isGridlineMode(state.gridlines ?? 'all', 'column')
  const lastCol = layout.colWidths.length - 1
  const colEntries = []

  for (let c = Math.max(cols.from, 0); c < cols.to; c++) {
    const col = columns?.[c]

    if (!col) continue

    colEntries.push({
      col,
      index: c,
      x: viewportColX(layout, c),
      width: layout.colWidths[c] || 0,
      rightInset: showColLines && (c < lastCol || blankTail) ? 1 : 0
    })
  }

  const start = Math.max(rows.from, 0)
  let y = viewportRowY(layout, start)

  for (let r = start; r < rows.to; r++) {
    y += paintBodyRow(ctx, state, records, r, colEntries, x0, bandEnd, y, W, H)
  }

  if (state.spans) paintSpanRegions(ctx, state, records, columns, rows, cols, W, H)
}

function isVeiledCell (state, row, colIndex) {
  const cell = state.editingCell

  return cell != null && cell.row === row && cell.col === colIndex
}

/** veil：编辑中格清空本格命中组并返回 true（调用方跳过内容绘制）——不清空会
    残留上一次绘制的条目矩形，浮层下方仍可点中 link/button */
function veilEditingCell (state, row, colIndex) {
  if (!isVeiledCell(state, row, colIndex)) return false

  if (state.itemHits) setItemHitGroup(state.itemHits, row, colIndex, [])

  return true
}

/** 本格右缘列线占用 px：非末列（或末列但有空白区）且 gridlines 含 column 时为 1；
    blankTail = stickyWidth > contentWidth（三处消费点同派生式） */
function rightInsetOf (state, colIndex) {
  const { layout } = state
  const blankTail = hasBlankTail(layout)
  const showsColLine = (colIndex < layout.colWidths.length - 1) || blankTail

  return showsColLine && isGridlineMode(state.gridlines ?? 'all', 'column') ? 1 : 0
}

/** 条目悬停注入：仅 hover 格产出 { kind, index, disabled }，其余格 undefined */
function cellHoverItemOf (state, row, colIndex) {
  const hover = state.hoverItem

  if (!hover || hover.row !== row || hover.col !== colIndex) return undefined

  return { kind: hover.kind, index: hover.index, disabled: hover.disabled }
}

/** 视口边缘部分可见格 clip（完全可见格跳过 save/clip/restore，画布外像素本被
    丢弃）；返回是否执行了 clip */
function clipIfPartial (ctx, rect, W, H) {
  const partial = rect.x < 0 || rect.y < 0 ||
    rect.x + rect.width > W || rect.y + rect.height > H

  if (!partial) return false

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, W, H)
  ctx.clip()

  return true
}

// 单元格内容绘制。spanOpts（region pass 专用）：regionHeight = 区域矩形高
// （内容垂直居中与行数上限）、rightInset 按区域末列取右缘列线占位
// （普通格缺省按本列求值）
function drawCellClipped (ctx, state, col, record, recordNumber, rect, row, colIndex, recordKey, W, H, spanOpts, rightInset) {
  if (veilEditingCell(state, row, colIndex)) return

  const clipped = clipIfPartial(ctx, rect, W, H)
  const itemHits = state.itemHits
  let itemRects = null

  drawCell(ctx, {
    col,
    record,
    recordNumber,
    emit: state.emit,
    rect,
    theme: state.theme,
    onImageLoad: state.onImageLoad,
    row,
    colIndex,
    flatInfo: state.flatInfo,
    expandedKeys: state.expandedKeys,
    recordKey,
    measure: state.measure,
    wrapCache: state.wrapCache,
    placeholder: state.placeholder,
    rightInset: spanOpts?.rightInset ?? rightInset ?? rightInsetOf(state, colIndex),
    regionHeight: spanOpts?.regionHeight,
    hoverItem: cellHoverItemOf(state, row, colIndex),
    onItemRect: itemHits ? entry => { (itemRects ??= []).push(entry) } : undefined
  })

  if (itemHits) {
    if (itemRects) setItemHitGroup(itemHits, row, colIndex, itemRects)
    else deleteItemHitGroup(itemHits, row, colIndex)
  }

  if (clipped) ctx.restore()
}

// —— 分区 3：固定左列区 ——

/** 固定左列区：整高不透明底重绘盖住滚过的表体。rows 限定重绘行区间（行带/单格
    脏区入口只画与脏带相交的行）；缺省整幅可视行 */
export function paintFixedArea (ctx, state, rows) {
  const { layout, theme } = state

  if (!layout.fixedCount) return

  const range = rows ?? viewRowsRange(layout)

  ctx.fillStyle = theme.bgNormal
  ctx.fillRect(0, 0, layout.fixedWidth, layout.stickyHeight)

  paintCellRange(ctx, state, range, { from: 0, to: layout.fixedCount })
  paintGridlines(ctx, state, range, { from: 0, to: layout.fixedCount }, layout.fixedWidth)

  // 分界线：横向滚动后强化色覆盖（对齐 .mu-table--x-scrolled .last-fixed-col）
  if (layout.scrollLeft > 0.5) {
    ctx.fillStyle = theme.borderColorStrong
    ctx.fillRect(layout.fixedWidth - 1, layout.headHeight, 1, layout.stickyHeight - layout.headHeight)
  }
}
