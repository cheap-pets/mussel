/** 视口几何换算共享纯函数（零内部依赖；paint / spans / editing / interaction 共引） */

export function viewportColX (layout, col) {
  return (layout.colLefts[col] || 0) - (col < layout.fixedCount ? 0 : layout.scrollLeft)
}

export function viewportRowY (layout, row) {
  return layout.headHeight + layout.rowGeometry.topAt(row) - layout.scrollTop
}

/** 有效内容右缘视口 x（末列右缘；n=0 时 0）——行底色/格线/表头/hover 带 cap 与 hit-test 共用 */
export function contentRightXOf (layout) {
  const n = layout.colWidths.length

  return n ? viewportColX(layout, n - 1) + (layout.colWidths[n - 1] || 0) : 0
}

/** 列总宽小于容器宽时存在右侧空白延伸区（三处绘制与编辑格线标志共源） */
export function hasBlankTail (layout) {
  return layout.stickyWidth > (layout.contentWidth || 0)
}
