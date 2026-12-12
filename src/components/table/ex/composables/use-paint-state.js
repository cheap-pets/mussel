/**
 * painter 持久 state 组装与重绘入口 composable。
 *
 * paintState 持久状态（原地变更后 invalidate/draw 即以新状态重绘）+
 * syncPaintState / redraw / invalidate / invalidateRow 四个壳级重绘入口。
 */
/**
 * host 消费面声明（供依赖审计 grep；「壳」= table-ex.vue host 字面量成员）
 * @host-reads props, emit, layout, displayRows, flatRows, spans, treeExpanded,
 *   wiredColumns, selectedKey, hover, hoverItem, cellButtonHover, resizeGuideX,
 *   selectedCell
 * @host-writes paintState, syncPaintState, redraw, invalidate, invalidateRow
 * @host-calls resolveRecordKey（壳）, cellEditableOf（壳）, getMeasure（壳）,
 *   getWrapCache（壳）, getEditingCellRef（壳）, getThemeWatcher（壳）,
 *   getPainter（壳）
 */
/**
 * @param {Object} host host 袋（消费面见文件头 @host-* 声明）
 * @returns {{ paintState, syncPaintState, redraw, invalidate, invalidateRow }}
 */
export function usePaintState (host) {
  const { props, emit } = host

  // 条目命中反查索引（row→col→rects[]）：painter 绘制时写入，点击/条目悬停链路经 paintState.itemHits 读取
  const itemHits = new Map()

  const paintState = {
    dpr: 1,
    layout: null,
    theme: null,
    records: props.records,
    displayRows: null,
    flatInfo: null,
    expandedKeys: null,
    spans: null,
    editable: props.editable,
    isCellEditableFn: null,
    measure: null,
    wrapCache: null,
    itemHits,
    columns: [],
    recordsOffset: props.recordsOffset,
    emit,
    keyField: props.keyField,
    getRecordKey: (record, row) => host.resolveRecordKey(record),
    selectedKey: null,
    headerChecked: props.headerChecked,
    gridlines: props.gridlines,
    hoverMode: props.hoverMode,
    striped: props.striped,
    orderBy: props.orderBy,
    placeholder: props.placeholder,
    hover: null,
    hoverItem: null,
    cellButtonHover: null,
    editingCell: null,
    resizeGuideX: null,

    // { row, col } | null 锚格坐标
    selectedCell: null
  }

  function syncPaintState () {
    paintState.layout = host.layout.value
    paintState.records = props.records
    paintState.displayRows = host.displayRows.value
    paintState.flatInfo = host.flatRows.value
      ? {
          levels: host.flatRows.value.levels,
          hasChildren: host.flatRows.value.hasChildren,
          parentKeys: host.flatRows.value.parentKeys,
          expandable: host.flatRows.value.expandable
        }
      : null
    paintState.spans = host.spans.value
    paintState.expandedKeys = props.tree ? host.treeExpanded.value : null
    paintState.editable = props.editable
    paintState.isCellEditableFn = host.cellEditableOf
    paintState.measure = host.getMeasure()
    paintState.wrapCache = host.getWrapCache()
    paintState.columns = host.wiredColumns.value
    paintState.recordsOffset = props.recordsOffset
    paintState.keyField = props.keyField
    paintState.selectedKey = host.selectedKey.value
    paintState.headerChecked = props.headerChecked
    paintState.gridlines = props.gridlines
    paintState.hoverMode = props.hoverMode
    paintState.striped = props.striped
    paintState.orderBy = props.orderBy
    paintState.placeholder = props.placeholder
    paintState.hover = host.hover.value

    // hoverMode none 总开关归一：条目 hover 色在表体 pass（drawCell）绘制，
    // 不经 paintOverlay 的 hoverMode 门控，切到 none 后（指针不动）须由本处立即置 null
    paintState.hoverItem = props.hoverMode === 'none' ? null : host.hoverItem.value

    // 格按钮两态色同受总开关归一（同 hoverItem 口径）
    paintState.cellButtonHover = props.hoverMode === 'none' ? null : host.cellButtonHover.value
    paintState.editingCell = host.getEditingCellRef()
    paintState.resizeGuideX = host.resizeGuideX.value

    // 与 hover 同级原地同步
    paintState.selectedCell = host.selectedCell.value
    paintState.theme = host.getThemeWatcher()?.snapshot ?? paintState.theme
  }

  function redraw () {
    syncPaintState()
    host.getPainter()?.draw(paintState)
  }

  // 脏区重绘一律 immediate：painter 的 rAF 队列 apply 的是上次绘制时的 state
  // 浅拷贝，本壳以持久 state 原地变更后必须同步应用才能以新状态重绘；
  // 同帧多次调用各自独立应用，范围即脏带本身
  function invalidate (region) {
    syncPaintState()

    return host.getPainter()?.invalidate(region, { state: paintState, immediate: true }) ?? false
  }

  function invalidateRow (row) {
    syncPaintState()

    return host.getPainter()?.invalidateRow(row, { state: paintState, immediate: true }) ?? false
  }

  return {
    paintState,
    syncPaintState,
    redraw,
    invalidate,
    invalidateRow
  }
}
