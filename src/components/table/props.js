/** mu-table 与 table-ex 共用的 13 个基础 props 定义与校验器 */
export const commonTableProps = {
  keyField: String,
  records: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] },
  selectedRecord: Object,
  selectedRecordKey: [String, Number],
  headerChecked: Object,
  orderBy: String,
  recordsOffset: { type: Number, default: 0 },
  fixedLeftColumns: Number,
  gridlines: {
    default: 'all',
    validator: v => ['none', 'all', 'row', 'column'].includes(v)
  },
  hoverMode: {
    default: 'row',
    validator: v => ['none', 'row', 'column', 'cross', 'cell'].includes(v)
  },
  striped: Boolean,
  placeholder: String
}
