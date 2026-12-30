/**
 * table-ex 树接线 composable：树展开集（内部持有 + 受控 prop 覆盖）、
 * childrenIndex/flatRows 平铺链、displayRows 读行集合（树开 = 平铺、
 * 树关 = records 原序）、树形列缺省接线（wiredColumns）与缩进回调、
 * toggle/expandAll/collapseAll 操作与三条树 watch（tree 开关 / treeProps /
 * treeExpandedKeys）。平铺与索引全部由 tree.js 纯函数产出；DOM 接线（锚定
 * 补偿写入 scrollTop、重绘）经 host 回调交回组件壳。
 */
/**
 * host 消费面声明（供依赖审计 grep；「壳」= table-ex.vue host 字面量成员）
 * @host-reads props, emit
 * @host-writes treeExpanded, treeOptions, childrenIndex, flatRows, displayRows,
 *   wiredColumns, treeColumnIndex, treeIndentsOf, applyTreeToggle, expandAll,
 *   collapseAll, getTreeExpandedKeys
 * @host-calls getPreparedColumns（壳）, getScrollEl / getLayout（壳）,
 *   commit（壳前向槽 → editor.commit）, relayout（壳前向槽，use-relayout 后覆盖）,
 *   recomputeViewWindows（提供方 use-relayout）, redraw（提供方 use-paint-state）
 */
import { computed, shallowRef, watch } from 'vue'

import { isTreeExcludedType } from '../shared/column-meta'
import { TREE_INDENT } from '../shared/constants'
import { buildChildrenIndex, buildFlatRows, resolveInitialExpandedKeys, toggleKey } from '../shared/tree'

/**
 * @param {Object} host host 袋（消费面见文件头 @host-* 声明；setup 期注册三条树 watch）
 *
 * @returns {{
 *   treeExpanded: Object, treeOptions: Object, childrenIndex: Object|null,
 *   flatRows: Object|null（buildFlatRows 产物：rows/levels/hasChildren/
 *   parentKeys/expandable 五平行数组，parentKeys 供 spans 树父链切断、
 *   expandable 供懒节点三角/命中判定）,
 *   displayRows: Array, wiredColumns: Array,
 *   treeColumnIndex: Number, treeIndentsOf: Function,
 *   applyTreeToggle: Function, expandAll: Function, collapseAll: Function,
 *   getTreeExpandedKeys: Function
 * }}
 */
export function useTreeRows (host) {
  const { props, emit } = host

  // 展开节点 key 集合（内部持有；受控 prop 引用变化覆盖，点击箭头 toggle + emit）
  const treeExpanded = shallowRef(new Set())

  // isLeaf 字段名映射：缺省 undefined = 特性关闭（对齐 tree 组件
  // DEFAULT_DATA_PROPS.isLeaf 未映射不生效的兼容语义）
  const treeOptions = computed(() => ({
    key: props.treeProps?.key ?? props.keyField ?? 'id',
    parentKey: props.treeProps?.parentKey ?? 'parentId',
    isLeaf: props.treeProps?.isLeaf ?? undefined
  }))

  // 子级索引（O(n) Map + hasChildren Set；树关 = null 零成本）。
  // recordsVersion 显式依赖（spans computed 同款先例）：records 就地 push 子级
  // （懒加载回填）不改变组内 computed 依赖的数组引用，须随版本号重算
  // （flatRows 经 childrenIndex 间接失效重建）
  const childrenIndex = computed(() => {
    if (!props.tree) return null

    void props.recordsVersion

    const { key, parentKey } = treeOptions.value

    return buildChildrenIndex(props.records, {
      keyOf: record => record?.[key],
      parentKeyOf: record => record?.[parentKey]
    })
  })

  // DFS 展开序平铺（迭代防爆栈、visited 防环、孤儿挂根）；树关 = null；
  // isLeafOf 映射开启时产出含懒节点的 expandable 平行数组
  const flatRows = computed(() => {
    if (!props.tree) return null

    const { key, parentKey, isLeaf } = treeOptions.value

    return buildFlatRows(props.records, {
      keyOf: record => record?.[key],
      parentKeyOf: record => record?.[parentKey],
      expandedKeys: treeExpanded.value,
      childrenIndex: childrenIndex.value,
      isLeafOf: isLeaf ? record => record?.[isLeaf] : null
    })
  })

  // 读行集合（painter/interaction/editor 全消费方经此取行）
  const displayRows = computed(() => (props.tree ? flatRows.value?.rows ?? [] : props.records))

  // 列接线：树开且未显式指定 treeNode 时缺省首个数据列为树形列；
  // check/rec_no 为图形列不作为树形列缺省
  const wiredColumns = computed(() => {
    const cols = host.getPreparedColumns()

    if (!props.tree || cols.some(col => col._isTreeColumn)) return cols

    let index = cols.findIndex(col => !isTreeExcludedType(col.type))

    if (index < 0) index = 0

    return cols.map((col, i) => (i === index ? { ...col, _isTreeColumn: true } : col))
  })

  const treeColumnIndex = computed(() => wiredColumns.value.findIndex(col => col._isTreeColumn))

  /** 树形列缩进回调：签名带列号——仅树形列返回 16×level+16，非树形多行列
      返回 0 不误扣；无树传 null 零成本 */
  function treeIndentsOf () {
    if (!props.tree) return null

    const colIndex = treeColumnIndex.value
    const levels = flatRows.value?.levels

    return (i, row) => (i === colIndex ? TREE_INDENT * (levels?.[row] ?? 0) + TREE_INDENT : 0)
  }

  // —— 展开操作 ——

  /** defaultExpandLevel 初始解析：首次入场 + tree 关闭→开启首开 + treeProps
      变化时调用；treeExpandedKeys 受控非空时直接取 prop（受控优先） */
  function resolveInitialExpansion () {
    if (!props.tree) return

    const { key, parentKey } = treeOptions.value

    treeExpanded.value = new Set(resolveInitialExpandedKeys({
      treeExpandedKeys: props.treeExpandedKeys,
      defaultExpandLevel: props.defaultExpandLevel,
      records: props.records,
      keyOf: record => record?.[key],
      parentKeyOf: record => record?.[parentKey],
      childrenIndex: childrenIndex.value
    }))
  }

  /** 树箭头 toggle：行号语义失效先提交（commit 幂等）→ toggle + emit → 平铺
      重建（displayRows computed 失效）→ 全量估高 + 几何 rebuild + spacer +
      锚定（视口首行内容保持）+ 整幅重绘。meta 携带命中行 record/level，
      免 O(n) 反查；toggle 后追加发 tree-expand / tree-collapse（载荷
      { key, record, level }，语义对齐 tree 组件 nodeExpand/nodeCollapse——
      每次 toggle 均发，消费方自判是否懒加载子级） */
  function applyTreeToggle (key, meta = {}) {
    const el = host.getScrollEl()
    const cur = host.getLayout()
    let anchor = null

    if (el && cur) {
      const geometry = cur.rowGeometry
      const row = geometry.offsetToRow(el.scrollTop)

      anchor = { record: displayRows.value?.[row], top: geometry.topAt(row) }
    }

    host.commit()

    treeExpanded.value = toggleKey(treeExpanded.value, key)
    emit('update:tree-expanded-keys', [...treeExpanded.value])
    emit(treeExpanded.value.has(key) ? 'tree-expand' : 'tree-collapse', {
      key,
      record: meta.record,
      level: meta.level
    })

    host.runAnchoredRelayout({
      shiftOf: nextLayout => {
        if (!anchor) return 0

        const row = (displayRows.value ?? []).indexOf(anchor.record)

        return row >= 0 ? nextLayout.rowGeometry.topAt(row) - anchor.top : 0
      }
    })
  }

  /** 展开全部：等价展开集 = 全部有子节点 key */
  function expandAll () {
    if (!props.tree || !childrenIndex.value) return

    host.commit()
    treeExpanded.value = new Set(childrenIndex.value.hasChildren)
    emit('update:tree-expanded-keys', [...treeExpanded.value])
    host.relayout()
  }

  function collapseAll () {
    host.commit()
    treeExpanded.value = new Set()
    emit('update:tree-expanded-keys', [])
    host.relayout()
  }

  /** 当前展开 key 数组（调试/受控回读） */
  function getTreeExpandedKeys () {
    return [...treeExpanded.value]
  }

  // —— 树 watch 契约 ——

  // 首次入场解析 defaultExpandLevel（取代 immediate watch 避免 setup 期空 relayout）
  resolveInitialExpansion()

  // tree 开/关 → displayRows 切换 records 原序/平铺 + 几何 rebuild + spacer +
  // 锚定 + 整幅重绘；关闭→开启首开重解析展开集（受控 prop 非空时直取 prop）
  watch(() => props.tree, (now, before) => {
    if (now && !before) resolveInitialExpansion()

    host.relayout()
  })

  // treeProps 引用变化 → key/parentKey 字段名变化使既有展开集语义失效 →
  // 清空展开集 + defaultExpandLevel 重解析 → childrenIndex/displayRows 全链重建
  watch(() => props.treeProps, () => {
    if (!props.tree) return

    resolveInitialExpansion()
    host.relayout()
  })

  // treeExpandedKeys 受控引用变化 → 覆盖内部 Set → 重建平铺
  watch(() => props.treeExpandedKeys, value => {
    if (value == null) return

    const next = new Set(value)
    const current = treeExpanded.value
    let same = current.size === next.size

    if (same) {
      for (const k of next) {
        if (!current.has(k)) {
          same = false
          break
        }
      }
    }

    treeExpanded.value = next

    if (!same) host.relayout()
  })

  return {
    treeExpanded,
    treeOptions,
    childrenIndex,
    flatRows,
    displayRows,
    wiredColumns,
    treeColumnIndex,
    treeIndentsOf,
    applyTreeToggle,
    expandAll,
    collapseAll,
    getTreeExpandedKeys
  }
}
