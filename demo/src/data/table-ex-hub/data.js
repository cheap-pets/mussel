export const STATUS_MAPPINGS = {
  active: '启用',
  pending: '待处理',
  archived: '已归档',
  default: '未知'
}

const STATUS_KEYS = ['active', 'pending', 'archived']

const LONG_TEXT =
  '用于验证自动换行、maxLines 钳制与进窗精算的长文本：中英文混排 Latin words 与数字 12345 交替出现，' +
  '超出 maxLines 时末行收缩显示省略号，行高随内容行数自动增长。'

export const BENCH_SCALE_OPTIONS = [
  { value: '1k', label: '1k', rows: 1000 },
  { value: '10k', label: '10k', rows: 10000 },
  { value: '100k', label: '100k', rows: 100000 }
]

export const CAPABILITY_SCENES = [
  { value: 'all', label: '综合全列型', desc: '覆盖 check / rec_no / text / enum / number / currency / date / bool / tag / list / link / progress / button / icon 与溢出 tooltip' },
  { value: 'editable', label: '行内编辑', desc: '单击单元格开启 input / select / date / switch / textarea 编辑，支持校验与滚动裁剪' },
  { value: 'tree', label: '树形与懒加载', desc: '树形缩进、展开/收起锚定、isLeaf:false 懒节点动态回填' },
  { value: 'spans', label: '合并单元格', desc: '左列 3 段 autoRowSpan 级联切断 + spanMethod 跨行跨列合并' },
  { value: 'multiline', label: '多行文本', desc: 'maxLines=3 / 10、动态 lineClamp 与超限 list dots' },
  { value: 'empty', label: '空态展示', desc: '自定义 #empty 插槽与 emptyText 回退对比' }
]

export function createShowcaseColumns () {
  return [
    {
      field: 'checked',
      type: 'check',
      width: 48,
      headerCheckbox: true,
      disabled: record => record.id % 10 === 0
    },
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 150, sortable: true, minWidth: 90 },
    {
      caption: '状态',
      field: 'status',
      type: 'enum',
      width: 96,
      sortable: true,
      mappings: STATUS_MAPPINGS,
      editable: true,
      editor: true,
      title: record => `状态码：${record.status}`
    },
    { caption: '数量', field: 'count', type: 'number', width: 92, sortable: true, editable: true, editor: { type: 'input', props: { type: 'number' } } },
    { caption: '金额', field: 'amount', type: 'currency', width: 118, color: r => (r.amount >= 5000 ? 'success' : 'primary'), editable: true, editor: true },
    { caption: '日期', field: 'date', type: 'date', width: 112, color: 'primary', editable: true, editor: true },
    { caption: '标签', field: 'tags', type: 'tag', width: 168 },
    { caption: '进度', field: 'progress', type: 'progress', width: 120, progressOption: r => ({ color: r.progressColor }) },
    { caption: '图标', field: 'icon', type: 'icon', width: 64 },
    { caption: '启用', field: 'active', type: 'bool', width: 76, color: (r, v) => (v ? 'success' : 'danger'), editable: true, editor: true },
    { caption: '条目列', field: 'list', type: 'list', listOption: { max: 3 }, width: 156, title: true },
    { caption: '链接', field: 'links', type: 'link', linkOption: { max: 2 }, width: 132, title: true },
    { caption: '操作', field: 'buttons', type: 'button', width: 140, buttons: r => r.buttons },
    {
      caption: '备注',
      field: 'memo',
      width: 200,
      editable: true,
      editor: { validate: v => (String(v).includes('错误') ? '备注不能包含"错误"' : true) },
      cellButton: { icon: 'dots' }
    },
    { caption: '长文本（溢出提示）', field: 'longText', width: 160 },
    { caption: '空值占位', field: 'empty', width: 110 }
  ]
}

export function createShowcaseRecords (count = 200) {
  const rows = new Array(count)
  const icons = ['clock', 'demoGlyphA', 'demoGlyphB']
  const progColors = ['success', 'primary', 'warning', 'danger']

  for (let i = 0; i < count; i++) {
    const n = i + 1

    rows[i] = {
      id: n,
      checked: i % 7 === 0,
      name: `记录 ${String(n).padStart(5, '0')}`,
      status: STATUS_KEYS[i % 3],
      count: (i * 17) % 1000,
      amount: Math.round(((i * 137.45) % 10000) * 100) / 100,
      date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      tags: i % 3 === 0
        ? [{ caption: 'V4', color: 'blue' }, { caption: '核心', color: 'green' }, { caption: '性能', color: 'orange' }, { caption: '可编辑', color: 'violet' }]
        : [{ caption: '标准', color: 'teal' }, '标签'],
      progress: (i * 11) % 101,
      progressColor: progColors[i % progColors.length],
      icon: icons[i % icons.length],
      active: i % 2 === 0,
      list: [`项 ${n}-1`, { label: `项 ${n}-2` }, `项 ${n}-3`, `项 ${n}-4`],
      links: [{ label: `文档 ${n}` }, { label: '危险项', danger: true }, { label: '更多' }],
      buttons: [{ caption: '详情', color: 'indigo' }, { icon: 'clock' }],
      memo: i % 8 === 0 ? '' : `备注内容 ${n}`,
      longText: i % 2 === 0 ? '短文本' : '极长文本夹具：用于验证表格单元格内容溢出时悬停自动弹出完整提示',
      empty: null
    }
  }

  return rows
}

export function createEditableColumns () {
  return [
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称（input）', field: 'name', width: 170, editable: true, editor: true },
    { caption: '状态（select）', field: 'status', type: 'enum', width: 120, mappings: STATUS_MAPPINGS, editable: true, editor: true },
    { caption: '数量（number）', field: 'count', type: 'number', width: 120, editable: true, editor: { type: 'input', props: { type: 'number' } } },
    { caption: '日期（date）', field: 'date', type: 'date', width: 132, editable: true, editor: true },
    { caption: '启用（switch）', field: 'active', type: 'bool', width: 112, editable: true, editor: true },
    {
      caption: '备注（validate + 格按钮）',
      field: 'memo',
      width: 240,
      editable: true,
      editor: { validate: v => (String(v).includes('错误') ? '不能包含"错误"' : true) },
      cellButton: { icon: 'dots' }
    },
    { caption: '多行（textarea）', field: 'detail', maxLines: 3, width: 280, editable: true, editor: { type: 'textarea' } }
  ]
}

export function createEditableRecords (count = 120) {
  return createShowcaseRecords(count).map((row, idx) => ({
    ...row,
    detail: idx % 3 === 0 ? LONG_TEXT : `第 ${idx + 1} 行可编辑多行备注`
  }))
}

export function createTreeColumns () {
  return [
    { caption: '节点名称（树形列）', field: 'name', treeNode: true, width: 260, sortable: true },
    { caption: '类型', field: 'kind', width: 110 },
    { caption: '数量', field: 'count', type: 'number', width: 100 },
    { caption: '日期', field: 'date', type: 'date', width: 120 },
    { caption: '说明', field: 'memo', maxLines: 3, width: 280, editable: true, editor: true }
  ]
}

export function createTreeRecords () {
  const rows = [
    { id: 1001, pid: null, name: '研发中心（懒加载）', kind: '部门', count: 128, date: '2026-01-01', memo: '点击箭头模拟异步加载子团队', isLeaf: false },
    { id: 1002, pid: null, name: '产品中心', kind: '部门', count: 64, date: '2026-01-05', memo: '含 2 个已加载子组' },
    { id: 2001, pid: 1002, name: '核心平台组', kind: '小组', count: 32, date: '2026-02-01', memo: LONG_TEXT },
    { id: 2002, pid: 1002, name: '组件库组', kind: '小组', count: 32, date: '2026-02-10', memo: '负责 Mussel 4 组件研发' },
    { id: 3001, pid: 2002, name: 'TableEx 专项', kind: '项目', count: 12, date: '2026-12-01', memo: 'Canvas 渲染与虚拟滚动' },
    { id: 3002, pid: 2002, name: 'Mussel 样式体系', kind: '项目', count: 8, date: '2026-11-15', memo: '令牌与暗色模式' }
  ]

  for (let i = 1; i <= 40; i++) {
    const id = 4000 + i

    rows.push({
      id,
      pid: null,
      name: `扩展分支 ${i}`,
      kind: '部门',
      count: i * 5,
      date: '2026-05-01',
      memo: `分支说明 ${i}`
    })

    for (let j = 1; j <= 3; j++) {
      rows.push({
        id: id * 10 + j,
        pid: id,
        name: `叶子节点 ${i}-${j}`,
        kind: '节点',
        count: j * 2,
        date: '2026-05-10',
        memo: `子项说明 ${i}-${j}`
      })
    }
  }

  return rows
}

export function createSpanColumns () {
  return [
    { caption: '大区（3 段级联）', field: 'region', width: 150, autoRowSpan: true },
    { caption: '状态（同值被切断）', field: 'group', width: 160, autoRowSpan: true },
    { caption: '产品线', field: 'product', width: 150 },
    { caption: '季度', field: 'quarter', width: 110 },
    { caption: '指标', field: 'metric', type: 'number', width: 110 },
    { caption: '备注', field: 'memo', width: 240 }
  ]
}

export function createSpanRecords () {
  return [
    { id: 1, region: '华东', group: '重点', product: 'A 系列', quarter: 'Q1', metric: 120, memo: '华东第一段（row 0-1）' },
    { id: 2, region: '华东', group: '重点', product: 'B 系列', quarter: 'Q1', metric: 150, memo: '右侧同值在 row=2 处切断' },
    { id: 3, region: '华北', group: '重点', product: 'A 系列', quarter: 'Q1', metric: 98, memo: '华北第二段（row 2-3，B1 回归）' },
    { id: 4, region: '华北', group: '重点', product: 'C 系列', quarter: 'Q2', metric: 210, memo: '右侧同值在 row=4 处切断' },
    { id: 5, region: '华南', group: '重点', product: 'D 系列', quarter: 'Q2', metric: 185, memo: '华南第三段（row 4-5）' },
    { id: 6, region: '华南', group: '重点', product: 'E 系列', quarter: 'Q2', metric: 160, memo: '段尾闭合' },
    { id: 7, region: '汇总', group: '合计', product: '—', quarter: '—', metric: 923, memo: 'spanMethod colspan=rest 演示' },
    { id: 8, region: '西南', group: '常规', product: 'F 系列', quarter: 'Q3', metric: 72, memo: '独立普通行' },
    { id: 9, region: '西北', group: '常规', product: 'G 系列', quarter: 'Q3', metric: 64, memo: '独立普通行' }
  ]
}

export function showcaseSpanMethod ({ record }) {
  if (record?.id === 7) return { product: { rowspan: 1, colspan: 'rest' } }

  return null
}

export function createMultilineColumns () {
  return [
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 130 },
    { caption: 'maxLines=3', field: 'long3', maxLines: 3, width: 240, editable: true, editor: true },
    { caption: 'maxLines=10', field: 'long10', maxLines: 10, width: 260 },
    { caption: '动态 lineClamp', field: 'legacy', multiline: true, lineClamp: r => (r.deep ? 3 : 1), width: 240 },
    { caption: '超限 list（max=3）', field: 'strings', type: 'list', listOption: { max: 3 }, width: 160 }
  ]
}

export function createMultilineRecords () {
  return Array.from({ length: 30 }, (_, i) => ({
    id: i + 1,
    name: i % 2 === 0 ? `展开行 ${i + 1}` : `紧凑行 ${i + 1}`,
    deep: i % 2 === 0,
    long3: i % 2 === 0 ? LONG_TEXT : '短文本单行展示',
    long10: i % 5 === 0 ? LONG_TEXT.repeat(2) : '常规说明文本',
    legacy: i % 2 === 0 ? LONG_TEXT : '按 record 动态计算为单行省略。',
    strings: i % 3 === 0 ? ['甲', '乙', '丙', '丁', '戊', '己'] : ['单条目']
  }))
}

// ---------- 性能基准场景 ----------

function createBenchSingleColumns () {
  return [
    { field: 'checked', type: 'check', width: 48, headerCheckbox: true },
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 220 },
    { caption: '状态', field: 'status', type: 'enum', width: 90, mappings: STATUS_MAPPINGS },
    { caption: '数量', field: 'count', type: 'number', width: 100 },
    { caption: '日期', field: 'date', type: 'date', width: 110 },
    { caption: '备注', field: 'memo', width: 200 }
  ]
}

function createBenchSingleRecords (count) {
  const rows = new Array(count)

  for (let i = 0; i < count; i++) {
    const n = i + 1

    rows[i] = {
      id: n,
      checked: false,
      name: `记录 ${String(n).padStart(6, '0')}`,
      status: STATUS_KEYS[i % 3],
      count: (i * 7) % 1000,
      date: `2026-${String((i % 12) + 1).padStart(2, '0')}-01`,
      memo: i % 9 === 0 ? '' : `备注内容 ${n}`
    }
  }

  return rows
}

function createBenchListColumns () {
  return [
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 200 },
    { caption: '条目', field: 'items', type: 'list', listOption: { max: 4 }, width: 280 },
    { caption: '数量', field: 'count', type: 'number', width: 100 }
  ]
}

function createBenchListRecords (count) {
  const rows = new Array(count)

  for (let i = 0; i < count; i++) {
    const n = i + 1
    const entries = new Array((i % 5) + 1)

    for (let j = 0; j < entries.length; j++) {
      entries[j] = j % 2 ? { label: `对象条目 ${n}-${j}` } : `条目 ${n}-${j}`
    }

    rows[i] = { id: n, name: `记录 ${n}`, items: entries, count: (i * 3) % 500 }
  }

  return rows
}

function createBenchMultilineColumns () {
  return [
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 160 },
    { caption: 'maxLines=3', field: 'memo', maxLines: 3, width: 300 },
    { caption: 'multiline', field: 'note', multiline: true, width: 240 }
  ]
}

function createBenchMultilineRecords (count) {
  const rows = new Array(count)

  for (let i = 0; i < count; i++) {
    const n = i + 1

    rows[i] = {
      id: n,
      name: `记录 ${n}`,
      memo: i % 3 === 0 ? LONG_TEXT : `短备注 ${n}`,
      note: i % 4 === 0 ? LONG_TEXT : `短说明 ${n}`
    }
  }

  return rows
}

function createBenchMixedColumns () {
  return [
    { field: 'checked', type: 'check', width: 48 },
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 180 },
    { caption: '标签', field: 'tags', type: 'tag', width: 180 },
    { caption: '进度', field: 'progress', type: 'progress', width: 120 },
    { caption: '条目', field: 'items', type: 'list', listOption: { max: 3 }, width: 220 },
    { caption: '备注', field: 'memo', maxLines: 3, width: 220 }
  ]
}

function createBenchMixedRecords (count) {
  const rows = new Array(count)

  for (let i = 0; i < count; i++) {
    const n = i + 1
    const entries = new Array((i % 4) + 1)

    for (let j = 0; j < entries.length; j++) entries[j] = `条目 ${n}-${j}`

    rows[i] = {
      id: n,
      checked: i % 2 === 0,
      name: `记录 ${n}`,
      tags: i % 2 ? [{ caption: '标签A', color: 'green' }, '标签B'] : ['单标签'],
      progress: (i * 7) % 100,
      items: entries,
      memo: i % 5 === 0 ? LONG_TEXT : `备注 ${n}`
    }
  }

  return rows
}

export const BENCH_SCENES = {
  single: { label: '全确定单行列', columns: createBenchSingleColumns, records: createBenchSingleRecords },
  list: { label: 'list 条目列', columns: createBenchListColumns, records: createBenchListRecords },
  multiline: { label: 'multiline 变高列', columns: createBenchMultilineColumns, records: createBenchMultilineRecords },
  mixed: { label: '混合列集', columns: createBenchMixedColumns, records: createBenchMixedRecords }
}
