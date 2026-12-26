<template>
  <demo-page
    path="data/table-ex"
    wide>
    <demo-section
      title="组件舞台"
      note="MuTableEx 挂载区（G0 为占位骨架，S1 接入真实组件）；拖拽右下角手柄调整容器尺寸（宽度与高度两个方向）"
      wide>
      <div
        class="ct-stage"
        :class="{ 'mu-dark': darkOnRoot }"
        :style="stageStyle">
        <mu-table-ex
          ref="canvasTableRef"
          :class="{ 'mu-dark': darkOnRoot }"
          :style="rowHeightOverride ? { '--mu-table_row-height': '48px' } : null"
          key-field="id"
          :columns="stageColumns"
          :records="stageRecords"
          :selected-record-key="selectedKey"
          :header-checked="headerChecked"
          :order-by="orderBy"
          :records-offset="recordsOffset"
          :fixed-left-columns="stageFixedColumns"
          :records-version="recordsVersion"
          :editable="editable"
          :resizable="resizable"
          :placeholder="placeholderText"
          :empty-text="emptyText"
          :tree="stageTree"
          :tree-props="treePropsBind"
          :tree-expanded-keys="treeExpandedKeys"
          :default-expand-level="defaultExpandLevel"
          :hover-mode="hoverMode"
          :span-method="stageSpanMethod"
          striped
          @header-click="onHeaderClick"
          @cell-click="onCellClick"
          @cell-item-click="onCellItemClick"
          @update:header-checked="onHeaderChecked"
          @update:cell-value="onCellValueChange"
          @update:selected-record="onSelectedRecord"
          @update:selected-record-key="onSelectedKeyChange"
          @update:order-by="onOrderByChange"
          @update:tree-expanded-keys="onTreeExpandedKeys"
          @tree-expand="onTreeExpand"
          @tree-collapse="onTreeCollapse"
          @column-resize="onColumnResize"
          @cell-button-click="onCellButtonClick">
          <template v-if="emptyVariant === 'slot'" #empty>
            <div class="ct-empty-slot">
              自定义空态（#empty 插槽）
            </div>
          </template>
        </mu-table-ex>
        <div
          class="ct-resize-handle"
          title="拖拽调整容器尺寸"
          @pointerdown="onStageResizeStart" />
      </div>
    </demo-section>

    <demo-section
      title="夹具控制"
      note="测试计划全部夹具与调试入口：数据规模、空态三变体、可编辑/调宽开关、受控绑定、引用替换、异步变更、主题覆盖与实例方法"
      wide>
      <div class="ct-controls">
        <div class="ct-control">
          <span>夹具场景</span>
          <mu-radio-group
            v-model="scene"
            :options="[
              { value: 'default', label: '默认' },
              { value: 'tree', label: '树' },
              { value: 'tree-lazy', label: '树（懒加载）' },
              { value: 'multiline', label: '多行文本' },
              { value: 'items', label: '条目/新列型' },
              { value: 'widths', label: '全类型默认宽' },
              { value: 'fixed', label: '固定列组合' },
              { value: 'narrow', label: '窄列' },
              { value: 'spans', label: '合并单元格' },
              { value: 'single', label: '单行列' }
            ]" />
        </div>

        <div class="ct-control">
          <span>hoverMode</span>
          <mu-radio-group
            v-model="hoverMode"
            :options="[
              { value: 'row', label: 'row' },
              { value: 'cell', label: 'cell' },
              { value: 'column', label: 'column' },
              { value: 'cross', label: 'cross' },
              { value: 'none', label: 'none' }
            ]" />
        </div>

        <div class="ct-control">
          <span>数据规模</span>
          <mu-radio-group
            v-model="dataScale"
            :options="[
              { value: 'full', label: '100000 行' },
              { value: 'few', label: '3 行' },
              { value: 'empty', label: '空（records=[]）' }
            ]" />
        </div>

        <div class="ct-control">
          <span>空态定制</span>
          <mu-radio-group
            v-model="emptyVariant"
            :options="[
              { value: 'none', label: '无' },
              { value: 'slot', label: '#empty 插槽' },
              { value: 'text', label: 'emptyText' }
            ]" />
        </div>

        <div class="ct-control">
          <span>editable</span>
          <mu-switch v-model="editable" />
        </div>

        <div class="ct-control">
          <span>resizable</span>
          <mu-switch v-model="resizable" />
        </div>

        <div class="ct-control">
          <span>placeholder 占位文本</span>
          <mu-switch v-model="placeholderOn" />
        </div>

        <div class="ct-control">
          <span>--mu-table_row-height 覆盖（48px，refreshTheme 后生效）</span>
          <mu-switch v-model="rowHeightOverride" />
        </div>

        <div class="ct-control">
          <span>根字号覆盖（18px，refreshTheme 后生效）</span>
          <mu-switch v-model="fontSizeOverride" />
        </div>

        <div class="ct-control">
          <span>mu-dark 挂组件根</span>
          <mu-switch v-model="darkOnRoot" />
        </div>

        <div class="ct-control">
          <span>fixedLeftColumns</span>
          <mu-input
            v-model="fixedLeftInput"
            class="ct-input--number"
            placeholder="0" />
        </div>

        <div class="ct-control">
          <span>recordsOffset</span>
          <mu-input
            v-model="recordsOffsetInput"
            class="ct-input--number"
            placeholder="0" />
        </div>

        <div class="ct-control">
          <span>树开关（仅树场景）</span>
          <mu-switch v-model="treeOn" />
        </div>

        <div class="ct-control">
          <mu-button caption="切换 treeProps 字段名" @click="onToggleTreeProps" />
        </div>

        <div class="ct-control">
          <span>defaultExpandLevel</span>
          <mu-input
            v-model="defaultExpandLevelInput"
            class="ct-input--number"
            placeholder="0" />
        </div>

        <div class="ct-control">
          <mu-button caption="expandAll()" @click="onExpandAll" />
          <mu-button caption="collapseAll()" @click="onCollapseAll" />
          <mu-button caption="树排序成本测量" @click="onMeasureTreeSort" />
        </div>

        <div class="ct-control">
          <span>scrollToRecord</span>
          <mu-input
            v-model="scrollToInput"
            class="ct-input--number"
            placeholder="记录 id 或行号" />
          <mu-button caption="跳转" @click="onScrollToRecord" />
        </div>

        <div class="ct-control">
          <mu-button caption="替换 columns（引用变化）" @click="onReplaceColumns" />
          <mu-button
            v-if="scene === 'spans'"
            caption="选中覆盖行（受控警告）"
            @click="onSelectCoveredRow" />
        </div>

        <div class="ct-control">
          <span>性能计数列（默认场景，初始水平视口外）</span>
          <mu-switch v-model="perfColumnOn" />
        </div>

        <div class="ct-control">
          <mu-button caption="异步改 records[0].memo + recordsVersion++" @click="onAsyncMutate" />
          <mu-button caption="recordsVersion++（仅通知）" @click="onNotifyRecordsVersion" />
        </div>

        <div class="ct-control">
          <mu-button caption="refreshTheme()" @click="onRefreshTheme" />
        </div>
      </div>

      <div class="ct-state">
        <span>orderBy：{{ orderBy || '（空）' }}</span>
        <span>headerChecked.checked：{{ headerChecked.checked }}</span>
        <span>recordsVersion：{{ recordsVersion }}</span>
        <span>场景：{{ scene }}{{ stageTree ? '（树开）' : (scene === 'tree' || scene === 'tree-lazy' ? '（树关）' : '') }}</span>
        <span>treeProps：{{ treePropsDisplay }}</span>
        <span>展开节点数：{{ treeExpandedKeys?.length ?? '（未受控）' }}</span>
        <span>平铺行数：{{ debugFlatRowsLength ?? '—' }}</span>
        <span>舞台尺寸：{{ stageWidth }} × {{ stageHeight }}</span>
      </div>
    </demo-section>

    <demo-section
      title="DOM 版 mu-table 参照"
      note="同列定义、同数据源（当前数据规模的前 20 行），供像素/视觉并排比对（A4/A7）；下表为 link 对象数组 + color 列 DOM 回归段（link.js/link.scss 改动，评审 6 P1）"
      wide>
      <mu-table
        class="ct-reference-table"
        :columns="columns"
        :records="referenceRecords"
        :header-checked="headerChecked"
        key-field="id"
        style="max-height: 320px"
        @update:header-checked="onHeaderChecked"
        @update:cell-value="onCellValueChange" />
      <mu-table
        class="ct-reference-table"
        :columns="linkReferenceColumns"
        :records="linkReferenceRecords"
        key-field="id"
        style="max-height: 220px; margin-top: 12px" />
    </demo-section>

    <demo-section
      title="调试面板"
      note="自检结果（self-checks 各模块断言 + 数据生成器断言）/ 重绘计数与 lastPaint 统计 / 主题快照；实例接入（S1）前统计显示为占位"
      wide>
      <div class="ct-debug">
        <div class="ct-debug__block ct-self-checks">
          <div class="ct-debug__header">
            <span>自检结果（{{ selfCheckSummary.passed }}/{{ selfCheckSummary.total }} 通过）</span>
            <mu-button caption="重跑自检" @click="runSelfChecks" />
          </div>
          <ul class="ct-check-list">
            <li
              v-for="result in selfCheckResults"
              :key="result.module + '/' + result.name"
              class="ct-check-item"
              :class="result.passed ? 'ct-check-item--pass' : 'ct-check-item--fail'">
              <span class="ct-check-item__mark">{{ result.passed ? '✓' : '✗' }}</span>
              <span class="ct-check-item__module">[{{ result.module }}]</span>
              <span class="ct-check-item__name">{{ result.name }}</span>
              <span class="ct-check-item__detail">{{ result.passed ? result.detail : result.error }}</span>
            </li>
            <li v-if="!selfCheckResults.length" class="ct-check-item">
              （尚无自检结果）
            </li>
          </ul>
        </div>

        <div class="ct-debug__block ct-paint-stats">
          <div class="ct-debug__header">
            <span>重绘统计（每 200ms 轮询实例）</span>
          </div>
          <div class="ct-kv">
            <span>实例状态</span>
            <span>{{ debugStats.available ? '已接入' : '未接入（S1）' }}</span>
            <span>重绘计数</span>
            <span>{{ debugStats.available ? debugStats.repaintCount : '—' }}</span>
            <span>lastPaint</span>
            <span class="ct-kv__code">{{ lastPaintText }}</span>
            <span>lastRelayout</span>
            <span class="ct-kv__code">{{ lastRelayoutText }}</span>
          </div>
        </div>

        <div class="ct-debug__block ct-theme-snapshot">
          <div class="ct-debug__header">
            <span>主题快照</span>
            <mu-button caption="打印主题快照" @click="onPrintThemeSnapshot" />
          </div>
          <pre class="ct-snapshot">{{ themeSnapshotText }}</pre>
        </div>
      </div>
    </demo-section>

    <demo-section
      title="事件日志"
      note="记录组件全部 emit（header-click / cell-click / update:* / column-resize），最新在上，上限 200 条"
      wide
      vertical>
      <div class="ct-debug__header">
        <span>共 {{ eventLogs.length }} 条</span>
        <mu-button caption="清空日志" @click="eventLogs.length = 0" />
      </div>
      <ol class="ct-event-log">
        <li v-for="log in eventLogs" :key="log.seq" class="ct-event-log__item">
          <span class="ct-event-log__seq">#{{ log.seq }}</span>
          <span class="ct-event-log__name">{{ log.name }}</span>
          <span class="ct-event-log__detail">{{ log.detail }}</span>
        </li>
        <li v-if="!eventLogs.length" class="ct-event-log__item">
          （组件接入后此处记录事件）
        </li>
      </ol>
    </demo-section>
  </demo-page>
</template>

<script setup>
  import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'

  import DemoPage from '../../common/demo-page.vue'
  import DemoSection from '../../common/demo-section.vue'
  import { runChecks } from './self-checks/index.js'
  // icon 列 cls 夹具（20261105-table-ex-icon-column）：注入 class 注册（码点解析随
  // install 同步执行；class 定义见 demo/src/common/style.css）
  import { installIcons } from 'mussel'

  // S1：真实组件本地接入（相对路径，不依赖 S2 全局注册；见 02-design.md S1 行）
  import { MuTableEx } from '../../../../src/components/table/ex/index.js'
  // 调试句柄用：与组件同参重算平铺行数（树场景状态展示/e2e 断言入口）
  import { buildChildrenIndex, buildFlatRows } from '../../../../src/components/table/ex/shared/tree.js'

  installIcons({
    demoGlyphA: 'mu-demo-glyph-a',
    demoGlyphB: 'mu-demo-glyph-b'
  })

  // ---------- 调试句柄（契约见 02-design.md 改动清单 demo 行） ----------
  // 组件挂载前为占位对象（getCellRect 返回 null 防误用抛错）；onMounted 起替换为
  // 组件实例（defineExpose：scrollToRecord / refreshTheme / getLayoutInfo /
  // getThemeSnapshot / getCellRect）。
  window.__canvasTable = {
    getCellRect: () => null
  }

  // 问题 8 调试夹具：舞台数据快照 getter（与 __canvasTable 组件实例并列，后者不含
  // 舞台数据）。契约：调用返回 { records: 当前舞台 records（含排序产物）, treeProps:
  // 当前 treeProps 绑定 }；供 A8 排序断言（同级有序/不跨节点）与成本夹具有效性判据
  // 读取。展开态仍走 __canvasTable.getTreeExpandedKeys()（两者不重复）。
  window.__ctStage = () => ({
    records: stageRecords.value,
    treeProps: treePropsBind.value
  })

  const canvasTableRef = ref(null)

  // ---------- 数据生成器（10 万行，确定性取值，供自检断言） ----------
  const RECORD_COUNT = 100000

  const STATUS_MAPPINGS = {
    active: '启用',
    pending: '待处理',
    archived: '已归档',
    default: '未知'
  }
  const STATUS_KEYS = ['active', 'pending', 'archived']

  function createRecords (count = RECORD_COUNT) {
    const records = new Array(count)

    for (let i = 0; i < count; i++) {
      const n = i + 1
      records[i] = {
        id: n,
        name: `记录 ${String(n).padStart(6, '0')}`,
        status: STATUS_KEYS[i % STATUS_KEYS.length],
        count: (i * 7) % 1000,
        amount: Math.round(((i * 13.37) % 10000) * 100) / 100,
        date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
        memo: i % 9 === 0 ? '' : `备注内容 ${n}`,
        active: i % 2 === 0,
        checked: false,
        level: (i % 3) + 1,
        // list/text.link/A9 占位夹具（20261104-table-column-type，R1 列级 link）：
        // 仅前几行配值（undefined 落占位）；list 列为全 text 列（无 column.link），
        // 条目遗留 link 键不参与渲染（负向夹具：仍渲染为纯文本条目）
        list: i < 5
          ? [`条目 ${n}`, { label: '遗留 link 键条目', link: true, id: n }, { label: '附加键条目', id: n + 1000 }]
          : undefined,
        textLink: i < 5 ? `链接 ${n}` : undefined,
        legacyArray: i < 3 ? ['甲', '乙'] : undefined,
        // A1/A3 夹具（20261110-table-ex-overflow-tooltip）：偶数行短文本 /
        // 奇数行长文本（31 字 ≈ 403px > 内容宽 134 → 溢出）
        longText: i % 2 === 0 ? '短文本' : '极长文本夹具：用于验证单元格文字溢出时悬停自动显示完整内容提示',
        empty: null
      }
    }

    return records
  }

  const records = ref(createRecords())

  // ---------- 列定义（A4 全部用例列 + decisions「[I1 前]②」夹具列） ----------
  function createDefaultColumns () {
    return [
      {
        field: 'checked',
        type: 'check',
        width: 48,
        headerCheckbox: true,
        // check disabled 夹具（id%10===0 禁用翻转，CheckColumn.disabled → attrs.disabled）
        disabled: record => record.id % 10 === 0
      },
      { caption: '#', type: 'rec_no', width: '56px' },
      // tooltip 夹具（20261030）：title:true 溢出才显示——160px 列宽下「记录 000001」
      // 不截断 → 不显示用例；DOM 版参照表同名列原生 title 无条件设置（对照时勿比可见性）
      { caption: '名称', field: 'name', sortable: true, minWidth: 80, title: true },
      {
        caption: '状态',
        field: 'status',
        type: 'enum',
        width: 100,
        sortable: true,
        mappings: STATUS_MAPPINGS,
        editable: true,
        editor: true,
        // tooltip 夹具（20261030）：函数 title 恒显示（ex 侧与 DOM 版原生 title 文案对照）
        title: record => `状态码：${record.status}`
      },
      // A1/A3 夹具（20261110-table-ex-overflow-tooltip）：未设置 title → 溢出自动
      // tooltip（奇数行长文本）；title:false 显式抑制对照列（同数据溢出不提示）
      { caption: '长文本（溢出提示）', field: 'longText', width: 150 },
      { caption: '长文本（title:false）', field: 'longText', width: 150, title: false },
      {
        caption: '数量',
        field: 'count',
        type: 'number',
        width: 100,
        sortable: true,
        editable: true,
        editor: { type: 'input', props: { type: 'number' } }
      },
      // color 夹具（20261103 双通道）：currency/date/bool 列色名——canvas 端 color 直取，
      // DOM 端落 text-{c} class（函数形态 amount / 字符串形态 date / null 回退 active）
      { caption: '金额', field: 'amount', type: 'currency', width: 120, color: r => (r.amount > 0 ? 'success' : 'danger'), editable: true, editor: true },
      { caption: '日期', field: 'date', type: 'date', width: 120, color: 'primary', editable: true, editor: true },
      {
        caption: '备注',
        field: 'memo',
        // text 列 color 夹具（mappings 收敛 enum 独有后 text 的染色能力，20261104）：
        // 非空值染 primary，空值无色
        color: (r, v) => (v ? 'primary' : null),
        width: 180,
        minWidth: 120,
        maxWidth: 260,
        editable: true,
        editor: {
          validate: value =>
            (String(value).includes('错误') ? '备注不能包含"错误"字样' : true)
        },
        // 问题 5 夹具（20261105 改造）：hover 格内最右侧格按钮——icon 收敛为
        // 注册名（内置 dots；pencil 未内置），onClick 属性移除、改组件
        // @cell-button-click 监听（payload { record, recordIndex, column }）
        cellButton: { icon: 'dots' }
      },
      // cls 形态 cellButton 夹具（终验 UNVERIFIED 补齐）：icon = installIcons 注入类名
      // demoGlyphA（svg 形态见备注列 dots）——hover 显示注入 glyph、点击走同一
      // @cell-button-click 链
      { caption: '启用', field: 'active', type: 'bool', width: 80, color: (r, v) => (v ? 'success' : null), editable: true, editor: true, cellButton: { icon: 'demoGlyphA' } },
      // 等级列：enum 类型（20261104）——options 显示映射（显示 label）+ 编辑 select
      // 下拉（column.options 原样通道，提交 number）；number 纯数值演示由数量列覆盖
      {
        caption: '等级',
        field: 'level',
        type: 'enum',
        width: 90,
        editable: true,
        editor: true,
        options: [{ value: 1, label: '低' }, { value: 2, label: '中' }, { value: 3, label: '高' }]
      },
      { caption: '锁定宽', field: 'level', width: 90, resizable: false },
      { caption: '覆盖文本', field: 'name', width: 150, text: record => `文本:${record.name}` },
      { caption: 'value 字符串', field: 'extra', width: 110, value: '固定值' },
      // list 列 / text.link 夹具（20261104-table-column-type）：仅前 5 行配数据
      // （其余 undefined 落占位，避免 10 万行性能夹具承压）；DOM 参照表与默认
      // 场景舞台同源（columns ref），canvas/DOM 并排比对载体（A1/A4）
      {
        caption: 'list 列',
        field: 'list',
        type: 'list',
        listOption: { max: 4 },
        width: 160,
        title: true
      },
      { caption: 'text.link', field: 'textLink', link: true, width: 110 },
      // A9 占位夹具：text 列数组值不再拆行，落占位（DOM 参照断言用）
      { caption: 'text 数组值（占位）', field: 'legacyArray', width: 150 },
      { caption: '空值占位', field: 'empty', width: 120 }
    ]
  }

  function createAlternateColumns () {
    return [
      { field: 'checked', type: 'check', width: 48, headerCheckbox: true },
      { caption: '#', type: 'rec_no', width: '56px' },
      { caption: '名称（替换后）', field: 'name', width: 220, sortable: true },
      { caption: '数量（替换后）', field: 'count', type: 'number', width: 140 },
      { caption: '备注（替换后）', field: 'memo', width: 240 }
    ]
  }

  // 单行列场景：全确定单行列（无 link/list、无变高候选、无 spans），records 走
  // default 分支（100000 行）。稳定引用（模块级 const，非每次重建）——mode 只升
  // 不降，「替换列」路径无法回到 uniform；不参与 canvas/DOM 参照对照（参照表
  // 绑定默认 columns）
  const singleLineColumns = createAlternateColumns()

  const columns = ref(createDefaultColumns())
  const columnsReplaced = ref(false)

  // 性能计数列夹具（20261105-measure-perf-apply B4，默认关闭）：列尾追加、
  // width 4000 → 左缘 ≈ 1944px 初始水平视口外（舞台 960，scrollLeft=0 不进
  // viewCols，绘制侧不消费），_value 求值计数落 window.__valueCalls——稳态
  // 滚动帧增量 = 测量侧（ensureRowMeasured）调用数；仅默认场景接线
  const perfColumn = {
    caption: '__perf',
    value: record => {
      window.__valueCalls = (window.__valueCalls || 0) + 1

      return record.name
    },
    width: 4000
  }

  function onReplaceColumns () {
    columns.value = columnsReplaced.value ? createDefaultColumns() : createAlternateColumns()
    columnsReplaced.value = !columnsReplaced.value
  }

  /** 合并场景夹具（demo 16）：受控把选中 key 写到覆盖行上——区域无选中反馈，
      组件侧 dev 警告一次（§5.8） */
  function onSelectCoveredRow () {
    const target = spanRecords[1]

    selectedKey.value = target.id
    logEvent('受控选中覆盖行（合并区域无反馈）', { id: target.id, name: target.name })
  }

  // ---------- 夹具场景数据（G3：树 / 多行 / 条目新列型 / 全类型默认宽 / 固定列组合） ----------

  const LONG_TEXT =
    '这是一段用于验证自动换行与 maxLines 钳制的长文本：中英文混排 Latin words 与数字 12345 交替出现，' +
    '字符数足以在当前列宽下折出多行，超出 maxLines 时末行收缩显示省略号，行高按内容行数增长。'

  // 树场景：1 万节点平铺（2000 根 × 4 叶）+ 前 4 根的深层子树（defaultExpandLevel 边界用）；
  // 同时写 pid / parentId 两套字段名（treeProps 切换控件用）
  function createTreeRecords () {
    const rows = []

    for (let i = 1; i <= 2000; i++) {
      rows.push({
        id: i,
        pid: null,
        parentId: null,
        name: `根节点 ${i}`,
        count: (i * 7) % 900,
        date: `2026-${String((i % 12) + 1).padStart(2, '0')}-01`,
        memo: i % 40 === 0 ? LONG_TEXT : `根节点备注 ${i}`
      })
    }

    for (let i = 0; i < 8000; i++) {
      const rootId = Math.floor(i / 4) + 1
      const id = 10001 + i

      rows.push({
        id,
        pid: rootId,
        parentId: rootId,
        name: `叶子节点 ${id}`,
        count: (i * 11) % 900,
        date: `2026-06-${String((i % 27) + 1).padStart(2, '0')}`,
        memo: `叶子备注 ${i}`
      })
    }

    // 深层子树：根 1 → 90001 → 90002/90003（defaultExpandLevel 2 断言用）
    rows.push({ id: 90001, pid: 1, parentId: 1, name: '深层节点 90001', count: 1, date: '2026-03-03', memo: '深层备注' })
    rows.push({ id: 90002, pid: 90001, parentId: 90001, name: '深层节点 90002', count: 2, date: '2026-03-03', memo: '深层备注' })
    rows.push({ id: 90003, pid: 90001, parentId: 90001, name: '深层节点 90003', count: 3, date: '2026-03-03', memo: '深层备注' })

    return rows
  }

  const treeRecords = createTreeRecords()

  // 懒加载树夹具（问题 3）：根 A/B 为 isLeaf:false 无子级（懒节点）、根 C 普通叶。
  // id 取 200001+ 与既有树夹具（1..90003）隔离，防受控展开集跨场景串键
  const lazyTreeRecords = [
    { id: 200001, pid: null, name: '懒加载根 A', count: 11, date: '2026-10-01', isLeaf: false },
    { id: 200002, pid: null, name: '懒加载根 B', count: 22, date: '2026-10-02', isLeaf: false },
    { id: 200003, pid: null, name: '普通叶根 C', count: 33, date: '2026-10-03' }
  ]

  let lazyChildSeq = 0

  const treeColumns = [
    { caption: '名称（树形列）', field: 'name', treeNode: true, width: 240, sortable: true },
    // 树形列长文本组合：树缩进扣减内容宽后折行（行高 e2e，实施约束 6）
    { caption: '长文本', field: 'memo', maxLines: 3, width: 220, editable: true, editor: true },
    // 合并单元格组合（02-design.md §9 demo 19）：数量列 autoRowSpan，跨父不合并
    // （parentKeys 父链切断）、同父连续同值合并；展开收起后随平铺重算
    { caption: '数量', field: 'count', type: 'number', width: 100, autoRowSpan: true },
    { caption: '日期', field: 'date', type: 'date', width: 110 }
  ]

  // 多行文本场景：maxLines 变体 / list 列（原数组拆行列，20261104 A9 后文本列
  // 不再消费数组值）/ text 列数组值占位夹具 / DOM 风格 multiline+lineClamp 兼容
  // （含函数形态，评审 6 P6）
  const multilineRecords = [
    {
      id: 1,
      name: 'deep 记录',
      deep: true,
      long3: LONG_TEXT,
      long10: LONG_TEXT,
      strings: ['甲', '乙', '丙', '丁', '戊'],
      nums: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      legacy: '函数 lineClamp 按 record 求值：deep 记录显示三行，超出部分末行收缩省略。'.repeat(4),
      legacyArray: ['拆行已移除', '数组落占位']
    },
    {
      id: 2,
      name: 'shallow 记录',
      deep: false,
      long3: LONG_TEXT,
      long10: '短文本单行',
      strings: ['只有一行'],
      nums: [3.14, 42],
      legacy: 'shallow 记录按求值仅一行（单行省略）。',
      legacyArray: ['占位']
    },
    {
      id: 3,
      name: '超限数组',
      deep: false,
      long3: '短文本',
      long10: LONG_TEXT,
      strings: ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'],
      nums: [1, 2],
      legacy: '常量 multiline（lineClamp 缺省 10 行上限）。'.repeat(10),
      legacyArray: ['甲', '乙', '丙']
    }
  ]

  const multilineColumns = [
    { caption: '名称', field: 'name', width: 130 },
    // tooltip 夹具（20261030）：LONG_TEXT 必 clamped → 溢出显示全文用例
    { caption: 'maxLines=3', field: 'long3', maxLines: 3, width: 220, editable: true, editor: true, title: true },
    { caption: 'maxLines=10', field: 'long10', maxLines: 10, width: 220 },
    // 原字符串数组拆行列改 list 列（20261104 A9）；tooltip 夹具：第 3 行 12 条目
    // > listOption.max 3 → dots 溢出用例（compile 内截断，DOM/canvas 同）
    { caption: '字符串 list（max=3）', field: 'strings', type: 'list', listOption: { max: 3 }, width: 140, title: true },
    { caption: '数字 list', field: 'nums', type: 'list', width: 110 },
    // A9 占位夹具：text 列数组值不再逐元素拆行，落占位（placeholder 开启时显示占位文本）
    { caption: 'text 数组值（占位）', field: 'legacyArray', width: 150 },
    {
      caption: 'multiline+lineClamp(函数)',
      field: 'legacy',
      multiline: true,
      lineClamp: record => (record.deep ? 3 : 1),
      width: 220
    }
  ]

  // 条目/新列型场景：link 三态（字符串数组/对象数组/单值数字）+ 超限 dots、
  // list 全 text 列与全 link 列（R1 列级 link：column.link 整列、条目级 link 键
  // 为负向夹具不参与渲染）、text.link 链色文本、彩色 tag、progress（记录级色）、
  // button（彩色/disabled）、icon 列（20261105-table-ex-icon-column：内置 svg 名 +
  // 注入 cls 名两形态 + 空值/未注册名占位负向夹具）
  const itemRecords = [
    {
      id: 1,
      name: '字符串数组',
      count: 120,
      links: ['Mussel 文档', 'GitHub 仓库', '更新日志'],
      list: ['纯文本项', { label: '遗留 link 键项', link: true }, { label: '附加键', id: 101 }],
      listLink: ['整列成链', { label: '附加键链接', id: 201 }, { label: 'teal 变体', color: 'teal' }],
      textLink: '链色文本',
      tags: [{ caption: '新品', color: 'green' }, '热门', { caption: '置顶', color: 'blue' }],
      progress: 30,
      progressColor: 'success',
      icon: 'clock',
      // button 图标（20261105-table-ex-icon-column 二轮）：caption 与 icon 互斥、
      // 有文本文本优先（icon 忽略不显示）——icon-only（svg 名）/ icon-only（cls
      // 名）/ caption+icon 文本优先演示 / caption+未注册名（icon 忽略，caption-only）；
      // icon-only 未注册名哨兵终止用例入 self-checks 不入 demo 宽列；
      // 「按钮」「链接按钮」两列同源消费，pill 与 link 形态各渲染一遍
      buttons: [
        { icon: 'clock' },
        { icon: 'demoGlyphA' },
        { caption: '编辑', icon: 'clock' },
        { caption: '删除', color: 'red', icon: 'noRegBtnGlyph' }
      ],
      // A2 夹具（20261110-table-ex-overflow-tooltip）：未溢出对照（合计远小于内容宽 134）
      tagsOverflow: ['短标', '甲'],
      buttonsOverflow: [{ caption: '短' }]
    },
    {
      id: 2,
      name: '对象数组',
      count: 456,
      links: [
        { caption: '主色链接', color: 'primary' },
        { caption: '危险链接', danger: true },
        { caption: '禁用链接', disabled: true },
        { caption: '青色链接', color: 'teal' }
      ],
      list: [{ label: '禁用项', disabled: true }, '纯文本项'],
      listLink: [
        { label: '危险链接项', color: 'danger' },
        { label: '禁用链接项', disabled: true },
        { caption: '旧键链接' }
      ],
      textLink: '危险文本',
      tags: [{ caption: 'V4', color: 'violet' }, { caption: 'LTS', color: 'orange' }],
      progress: 75,
      progressColor: 'warning',
      icon: 'demoGlyphA',
      buttons: [{ caption: '详情', color: 'indigo' }, { caption: '禁用', disabled: true }],
      // A2 夹具（20261110-table-ex-overflow-tooltip）：8 标签远超内容宽 134；
      // 第二个 caption 18 字远超首个按钮后的剩余宽 → 均必然溢出
      tagsOverflow: Array.from({ length: 8 }, (_, i) => `溢出标签${i + 1}`),
      buttonsOverflow: [{ caption: '短' }, { caption: '这是一条超长按钮文字标题溢出提示夹具' }]
    },
    {
      id: 3,
      name: '单值数字',
      count: 789,
      links: 12345,
      list: '标量（落占位）',
      listLink: 456,
      textLink: '主色文本',
      tags: '单标签',
      progress: 100,
      progressColor: 'primary',
      icon: 'demoGlyphB',
      buttons: [{ caption: '唯一' }]
    },
    {
      id: 4,
      name: '超限 dots',
      count: 24,
      links: Array.from({ length: 12 }, (_, i) => `链接 ${i + 1}`),
      list: Array.from({ length: 12 }, (_, i) => `条目 ${i + 1}`),
      listLink: Array.from({ length: 12 }, (_, i) => ({ label: `链接条目 ${i + 1}`, color: i % 3 === 0 ? 'teal' : undefined })),
      textLink: '链色文本',
      tags: Array.from({ length: 12 }, (_, i) => `标签 ${i + 1}`),
      progress: 50,
      progressColor: 'danger',
      // 负向夹具：未注册名落占位 + dev warn 一次
      icon: 'noRegGlyph',
      buttons: [{ caption: 'A' }, { caption: 'B' }, { caption: 'C', color: 'grape' }]
    },
    {
      id: 5,
      name: '空值行',
      count: 8,
      links: '空值行链接',
      list: ['空值行条目'],
      textLink: '空值行文本',
      tags: '空值行标签',
      progress: 10,
      progressColor: 'cyan',
      // 负向夹具：icon 空值落占位不 warn
      icon: null,
      buttons: [{ caption: '空值行' }]
    }
  ]

  const itemColumns = [
    { caption: '名称', field: 'name', width: 120 },
    // A2 夹具（20261110-table-ex-overflow-tooltip）：tag 横排与 button 组
    // 溢出自动 tooltip（row2 溢出 / row1 未溢出对照）
    { caption: '标签（溢出）', field: 'tagsOverflow', type: 'tag', width: 150 },
    { caption: '按钮（溢出）', field: 'buttonsOverflow', type: 'button', width: 150, buttons: record => record.buttonsOverflow },
    // +n 夹具（20261110-tag-overflow-plus-n）：tag 列溢出 +n 汇聚 pill。右对齐使
    // pill 右缘恒贴内容区右缘（hover 定位确定性，itemsStartX right 分支）；
    // title:false 对照列验证 +n tooltip 受 title 协议抑制（设计裁决）；field 复用
    // tagsOverflow（row1 未溢出 / row2 8 标签溢出，与「标签（溢出）」列同源）
    { caption: '标签（+n）', field: 'tagsOverflow', type: 'tag', width: 150, align: 'right' },
    { caption: '标签（+n·title:false）', field: 'tagsOverflow', type: 'tag', width: 150, align: 'right', title: false },
    // link 恢复不可编辑（问题 4，decisions [S1]）：摘除原 editable/editor 配置；
    // tooltip 夹具（20261030）：第 4 行 12 条 > maxItems 10 → dots 溢出用例
    { caption: '链接（三态）', field: 'links', type: 'link', width: 170, title: true },
    // list 全 text 列（20261104，R1 列级 link）：仅接受数组值、每项单行省略、
    // 全条目可点击；条目遗留 link 键不参与渲染（负向夹具）；
    // 第 4 行 12 条目 > maxItems 10 → canvas dots；第 3 行标量落占位（A4）
    { caption: 'list 全 text 列', field: 'list', type: 'list', width: 170, title: true },
    // list 全 link 列（column.link 列级，R1 语义迁移）：整列条目链色渲染
    // （缺省 primary、条目 color 覆盖、disabled 置灰拦截）；第 3 行标量落占位
    { caption: 'list 全 link 列', field: 'listLink', type: 'list', link: true, width: 170, title: true },
    // text.link（20261106 起双通道同口径：canvas 通道 hover 下划线 + pointer 光标，
    // 点击仍走 cell-click）
    { caption: 'text.link', field: 'textLink', link: true, width: 110 },
    { caption: '标签（彩色）', field: 'tags', type: 'tag', width: 210 },
    {
      caption: '进度',
      field: 'progress',
      type: 'progress',
      width: 130,
      progressOption: record => ({ color: record.progressColor, showText: true })
    },
    { caption: '按钮', field: 'buttons', type: 'button', width: 180, buttons: record => record.buttons },
    // link 形态按钮（column.link）：整列纯文字链渲染，数据与 pill 按钮同源对照
    // （同名键注记：button 列 column.link 为「链接形态按钮」，与 text 列 link 选项同名不同义）
    { caption: '链接按钮', field: 'buttons', type: 'button', link: true, width: 180, buttons: record => record.buttons },
    // icon 列（20261105-table-ex-icon-column）：单图标纯展示——第 1 行内置 svg 名、
    // 2/3 行注入 cls 名（转义/字面两形态）、第 4 行未注册名与第 5 行空值落占位
    { caption: '图标', field: 'icon', type: 'icon', width: 80, title: true },
    // color / iconOption.size 用例：primary 染色 + 20px（缺省 16 对照）
    { caption: '图标（color/size）', field: 'icon', type: 'icon', width: 130, color: (r, v) => (v ? 'primary' : null), iconOption: { size: 20 } }
  ]

  // 全类型默认宽场景：全部列不配 width（A3.2 类型感知双值基线，含 bool 与无 type 列）
  const widthRecords = [
    {
      id: 1,
      name: '无 type 文本列',
      count: 123,
      amount: 45.6,
      status: 'active',
      date: '2026-10-25',
      datetime: '2026-10-25 08:30:00',
      active: true,
      links: '默认宽链接',
      tags: ['默认', '宽度'],
      progress: 66,
      buttons: [{ caption: '操作' }],
      img: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    },
    {
      id: 2,
      name: '第二行记录',
      count: 456,
      amount: 78.9,
      status: 'pending',
      date: '2026-11-01',
      datetime: '2026-11-01 23:59:59',
      active: false,
      links: ['链接一', '链接二'],
      tags: '单标签',
      progress: 20,
      progressColor: 'teal',
      buttons: [{ caption: '查看', color: 'cyan' }]
    }
  ]

  const widthColumns = [
    { field: 'checked', type: 'check', headerCheckbox: true },
    { caption: '#', type: 'rec_no' },
    { caption: '文本（无 type）', field: 'name' },
    { caption: '数量', field: 'count', type: 'number' },
    { caption: '金额', field: 'amount', type: 'currency' },
    { caption: '状态', field: 'status', type: 'text', mappings: STATUS_MAPPINGS },
    { caption: '日期', field: 'date', type: 'date' },
    { caption: '日期时间', field: 'datetime', type: 'datetime' },
    { caption: '启用', field: 'active', type: 'bool' },
    { caption: '链接', field: 'links', type: 'link' },
    { caption: '标签', field: 'tags', type: 'tag' },
    { caption: '进度', field: 'progress', type: 'progress' },
    { caption: '按钮', field: 'buttons', type: 'button' },
    { caption: '图片', field: 'img', type: 'img' },
    { caption: '自定义类型', field: 'name', type: { render: () => ({ text: '自定义渲染' }) } }
  ]

  // 固定列组合场景：fixedLeftColumns=2，link 在固定区、button 在滚动区（双 pass 命中 e2e）。
  // records 复用 itemRecords（含 count 字段——数量列数据源，verify-1 失败项 2 补 NaN 修复）
  const fixedColumns = [
    { caption: 'ID', field: 'id', width: 70 },
    { caption: '固定链接', field: 'links', type: 'link', width: 160 },
    { caption: '名称', field: 'name', width: 320 },
    { caption: '标签', field: 'tags', type: 'tag', width: 200 },
    { caption: '数量', field: 'count', type: 'number', width: 100 },
    {
      caption: '按钮（滚动区）',
      field: 'buttons',
      type: 'button',
      width: 190,
      buttons: record => record.buttons
    }
  ]

  // 窄列场景（R1/测试计划 #16①）：全部列显式定宽、ΣcolWidths = 576 ≈ 60% 舞台宽
  // （960，可拖 grip 调整）——行背景充满视口右缘断言的 e2e 载体（striped 恒开，
  // 组件根属性）；列不配 editor，点击只选中不开编辑（选中行底色断言用）。
  // records 复用默认数据源（name/count 字段）
  const narrowColumns = [
    { caption: '#', type: 'rec_no', width: 56 },
    { caption: '名称', field: 'name', width: 280 },
    { caption: '数量', field: 'count', type: 'number', width: 240 }
  ]

  // 合并单元格场景（02-design.md §9 demo 14–20）：三级分组（分类/子类/名称）全开
  // autoRowSpan + 组内小计行（spanMethod + colspan 'rest'）+ 首列固定。每组 7 条目
  // + 1 小计（组高 8 行 ≈ 288px > 半个舞台高，锚行可滚出窗口）：验证 hover cell
  // 残影、锚行滚出后条目/img 链路、覆盖行选中底色随动、事件载荷主行、排序重算。
  // 小计行 cat/sub 置空（空值分段边界，把小计行从 autoRowSpan 分组中隔离，§2.2 规则 2）
  const SPAN_IMG =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="28">' +
        '<rect width="48" height="28" rx="4" fill="#409eff"/>' +
        '<text x="24" y="18" font-size="12" text-anchor="middle" fill="#fff">IMG</text></svg>'
    )

  function createSpanRecords () {
    const rows = []
    let id = 0

    for (const cat of ['数码', '家居']) {
      for (const sub of ['电脑', '配件']) {
        for (let i = 0; i < 7; i++) {
          rows.push({
            id: ++id,
            cat,
            sub,
            name: `${cat}-${sub}-item-${i + 1}`,
            tags: i % 2 ? [{ caption: '热卖', color: 'red' }] : ['新品'],
            count: i + 1,
            img: SPAN_IMG,
            links: [{ caption: `链接 ${i + 1}`, color: 'primary' }]
          })
        }

        rows.push({
          id: ++id,
          cat: null,
          sub: null,
          name: `${cat}/${sub} 小计`,
          count: 28,
          summary: `${cat}/${sub} 小计`,
          isTotal: true
        })
      }
    }

    return rows
  }

  const spanRecords = createSpanRecords()

  const spanColumns = [
    { caption: '分类', field: 'cat', width: 100, autoRowSpan: true },
    { caption: '子类', field: 'sub', width: 100, autoRowSpan: true },
    // 名称列 sortable（demo 20：打开排序合并随行序重算 + dev 警告）、可编辑（demo 18 主行载荷）
    { caption: '名称', field: 'name', width: 170, autoRowSpan: true, sortable: true, editable: true, editor: true },
    // 标签列 autoRowSpan: true（图形列 true 形态不合并的 dev 警告演示，§2.2 规则 1）
    { caption: '标签', field: 'tags', type: 'tag', width: 130, autoRowSpan: true },
    { caption: '数量', field: 'count', type: 'number', width: 80, editable: true, editor: true },
    // 小计列 = spanMethod 'rest' 主格（demo 17），'rest' 展开到本行末列（图片/链接）
    { caption: '小计', key: 'summary', field: 'summary', width: 130 },
    { caption: '图片', field: 'img', type: 'img', width: 90 },
    { caption: '链接', field: 'links', type: 'link', width: 130 }
  ]

  /** 小计行跨列声明（§2.4 示例同构）：isTotal 行 summary 'rest'，其余行 null */
  function spanSpanMethod ({ record }) {
    return record?.isTotal ? { summary: { colspan: 'rest' } } : null
  }

  // DOM 版 link 对象数组 + color 回归段（link.js/link.scss 改动的 DOM 侧 e2e，评审 6 P1）
  const linkReferenceColumns = [
    { caption: '名称', field: 'name', width: 130 },
    { caption: '链接（对象数组 + color）', field: 'links', type: 'link' }
  ]

  const linkReferenceRecords = [
    {
      id: 1,
      name: '主色/红色',
      links: [{ caption: '主色链接', color: 'primary' }, { caption: '红色链接', color: 'red' }]
    },
    {
      id: 2,
      name: 'danger/disabled',
      links: [{ caption: '危险链接', danger: true }, { caption: '禁用链接', disabled: true }]
    },
    {
      id: 3,
      name: 'teal/lime',
      links: [{ caption: '青色链接', color: 'teal' }, { caption: '青柠链接', color: 'lime' }]
    }
  ]

  // ---------- 受控状态（headerChecked / orderBy / 选中） ----------
  const headerChecked = ref({ checked: false })
  const orderBy = ref('')
  const selectedKey = ref(null)

  // 展示型排序：父级按 orderBy（'field:asc' | 'field:desc' | ''）执行实际排序。
  // applyOrder（问题 8 A 案）：排序比较器抽取——order 为空原样返回同一引用，否则
  // 返回拷贝排序（非破坏性，orderBy 清空即恢复原序）；比较逻辑与抽取前 sortedRecords
  // 逐字相同。显式 order 参数供「树排序成本测量」夹具在 orderBy 复位后单独计时
  // （否则夹具第 1 步复位 orderBy 后计时的是一次恒 0ms 的空排序）。
  function applyOrder (list, order = orderBy.value) {
    if (!order) return list

    const [field, direction] = order.split(':')

    return [...list].sort((a, b) => {
      const va = a[field]
      const vb = b[field]
      const cmp =
        typeof va === 'string' ? va.localeCompare(vb) : va === vb ? 0 : va > vb ? 1 : -1

      return direction === 'desc' ? -cmp : cmp
    })
  }

  const sortedRecords = computed(() => applyOrder(records.value))

  // 树场景排序产物（问题 8 A 案）：treeRecords 保持 const 数组（排序经 computed 派生，
  // applyOrder 返回拷贝不改原数组）；「同级子节点内排序、不跨节点」由 tree.js
  // buildChildrenIndex 收集序 + buildFlatRows DFS 重组语义保证
  const sortedTreeRecords = computed(() => applyOrder(treeRecords))

  // ---------- 夹具状态 ----------
  const dataScale = ref('full') // full | few | empty
  // 场景白名单：?scene= 初始值经 URL 直载，非白名单值回退 default
  const SCENE_WHITELIST = ['default', 'tree', 'tree-lazy', 'multiline', 'items', 'widths', 'fixed', 'narrow', 'spans', 'single']
  const sceneParam = new URLSearchParams(location.search).get('scene')
  const scene = ref(SCENE_WHITELIST.includes(sceneParam) ? sceneParam : 'default') // default | tree | tree-lazy | multiline | items | widths | fixed | narrow | spans | single
  const emptyVariant = ref('none') // none | slot | text
  const editable = ref(true)
  const resizable = ref(true)
  const placeholderOn = ref(false)
  const rowHeightOverride = ref(false)
  const fontSizeOverride = ref(false)
  const darkOnRoot = ref(false)
  const fixedLeftInput = ref('0')
  const recordsOffsetInput = ref('0')
  const scrollToInput = ref('')
  const recordsVersion = ref(0)
  // 性能计数列开关（B4 采样夹具，默认关闭）
  const perfColumnOn = ref(false)
  // hover 模式（合并单元格 demo 14：cell 模式区域高亮/移出无残影；其余场景默认 row）
  const hoverMode = ref('row')

  // 树场景受控状态（A2.4）：treeExpandedKeys 初始 null = 非受控（组件按
  // defaultExpandLevel 首开解析）；箭头点击后进入受控
  const treeOn = ref(true)
  const treePropsAlternate = ref(false)
  const defaultExpandLevelInput = ref('1')
  const treeExpandedKeys = ref(null)

  const fixedLeftColumns = computed(() => Math.max(0, Number(fixedLeftInput.value) || 0))
  const recordsOffset = computed(() => Math.max(0, Number(recordsOffsetInput.value) || 0))
  const placeholderText = computed(() => (placeholderOn.value ? '待填写' : ''))
  const emptyText = computed(() => (emptyVariant.value === 'text' ? '暂无数据（emptyText）' : ''))

  const displayRecords = computed(() => {
    if (dataScale.value === 'empty') return []
    if (dataScale.value === 'few') return sortedRecords.value.slice(0, 3)
    return sortedRecords.value
  })

  // —— 场景接线（列/记录/树 props 按夹具场景切换） ——

  const stageTree = computed(() => (scene.value === 'tree' || scene.value === 'tree-lazy') && treeOn.value)

  // 懒加载场景固定 isLeaf 字段映射（数据仅含 pid，不参与 treePropsAlternate 切换）
  const treePropsBind = computed(() => {
    if (scene.value === 'tree-lazy') return { key: 'id', parentKey: 'pid', isLeaf: 'isLeaf' }

    return treePropsAlternate.value
      ? { key: 'id', parentKey: 'parentId' }
      : { key: 'id', parentKey: 'pid' }
  })

  const treePropsDisplay = computed(() => {
    const treeScene = scene.value === 'tree' || scene.value === 'tree-lazy'

    return stageTree.value || treeScene ? JSON.stringify(treePropsBind.value) : '—'
  })

  const defaultExpandLevel = computed(() => {
    const n = Number(defaultExpandLevelInput.value)

    return Number.isFinite(n) ? n : 0
  })

  const SCENE_COLUMNS = {
    tree: treeColumns,
    'tree-lazy': treeColumns,
    multiline: multilineColumns,
    items: itemColumns,
    widths: widthColumns,
    fixed: fixedColumns,
    narrow: narrowColumns,
    spans: spanColumns,
    single: singleLineColumns
  }

  const stageColumns = computed(() => {
    const sceneColumns = SCENE_COLUMNS[scene.value]

    if (sceneColumns) return sceneColumns

    // 性能夹具仅默认场景列尾追加（B4 采样开关，默认关闭）；DOM 参照表用
    // columns 原引用，不受影响
    return perfColumnOn.value ? [...columns.value, perfColumn] : columns.value
  })

  const stageRecords = computed(() => {
    switch (scene.value) {
      case 'tree': return sortedTreeRecords.value
      case 'tree-lazy': return lazyTreeRecords
      case 'multiline': return multilineRecords
      case 'items':
      case 'fixed': return itemRecords
      case 'widths': return widthRecords
      case 'spans': return applyOrder(spanRecords)
      default: return displayRecords.value
    }
  })

  // spanMethod 仅合并场景注入（其余场景 prop 恒 undefined，走无合并路径）
  const stageSpanMethod = computed(() => (scene.value === 'spans' ? spanSpanMethod : undefined))

  // 固定列组合场景强制固定区 ≥ 2（link 在固定区、button 在滚动区）；
  // 合并场景强制 ≥ 1（demo 17 首列固定，固定区 region pass 两遍式）
  const stageFixedColumns = computed(() => {
    if (scene.value === 'fixed') return Math.max(2, fixedLeftColumns.value)
    if (scene.value === 'spans') return Math.max(1, fixedLeftColumns.value)

    return fixedLeftColumns.value
  })

  // 平铺行数（调试/e2e）：与组件同参重算（展开集优先取组件实例受控回读）；
  // 数据源取舞台 records（树/懒加载树场景各取其数据）
  const debugFlatRowsLength = computed(() => {
    if (!stageTree.value) return null

    const keys = treeExpandedKeys.value ?? window.__canvasTable?.getTreeExpandedKeys?.() ?? []
    const props = treePropsBind.value
    const rows = stageRecords.value
    const childrenIndex = buildChildrenIndex(rows, {
      keyOf: record => record?.[props.key],
      parentKeyOf: record => record?.[props.parentKey]
    })

    return buildFlatRows(rows, {
      keyOf: record => record?.[props.key],
      parentKeyOf: record => record?.[props.parentKey],
      expandedKeys: new Set(keys),
      childrenIndex
    }).rows.length
  })

  function onToggleTreeProps () {
    treePropsAlternate.value = !treePropsAlternate.value
    logEvent('treeProps 切换', treePropsBind.value)
  }

  function onTreeExpandedKeys (keys) {
    treeExpandedKeys.value = keys
    logEvent('update:tree-expanded-keys', { count: keys.length, keys: keys.slice(0, 8) })
  }

  // 懒加载消费范式（问题 3，对齐 demo/src/data/tree-advanced loadChildren）：
  // tree-expand 载荷 { key, record, level }，isLeaf:false 且未回填过才异步加载；
  // 就地 push 子级 + recordsVersion++ 通知 relayout（不替换 records 引用，不闪顶）
  function onTreeExpand (payload) {
    logEvent('tree-expand', payload)

    if (payload.record?.isLeaf !== false) return
    if (lazyTreeRecords.some(r => r.pid === payload.key)) return

    setTimeout(() => {
      for (let i = 1; i <= 3; i++) {
        lazyTreeRecords.push({
          id: 200101 + lazyChildSeq++,
          pid: payload.key,
          name: `子节点 ${String(payload.key).slice(-1)}-${i}`,
          count: i,
          date: '2026-10-29'
        })
      }

      recordsVersion.value++
      logEvent('懒加载回填（recordsVersion++）', { parent: payload.key })
    }, 300)
  }

  function onTreeCollapse (payload) {
    logEvent('tree-collapse', payload)
  }

  function onExpandAll () {
    window.__canvasTable?.expandAll?.()
    logEvent('expandAll（调试按钮）')
  }

  function onCollapseAll () {
    window.__canvasTable?.collapseAll?.()
    logEvent('collapseAll（调试按钮）')
  }

  function onCellItemClick (payload) {
    logEvent('cell-item-click', payload)
  }

  // 格按钮派发（20261105 改造）：onClick 属性移除后改组件事件监听，payload
  // { record, recordIndex, column } 与旧 onClick 参数一致
  function onCellButtonClick (payload) {
    logEvent('cell-button-click', payload)
  }

  // DOM 版参照：同列定义、同数据源前 20 行（10 万行 DOM 全量渲染不可行，取视口对齐子集）
  const referenceRecords = computed(() => displayRecords.value.slice(0, 20))

  // ---------- 舞台尺寸与主题覆盖 ----------
  const stageWidth = ref(960)
  const stageHeight = ref(420)

  const stageStyle = computed(() => {
    const style = { width: `${stageWidth.value}px`, height: `${stageHeight.value}px` }

    // --mu-table_row-height 覆盖须落在组件根（.mu-table-ex 自身声明 --mu-table_row-height: 36px，
    // 父容器内联会被组件根的类声明覆盖，与 DOM 版 .mu-table 同语义），经 :style 绑在标签上
    if (fontSizeOverride.value) style['font-size'] = '18px'

    return style
  })

  function onStageResizeStart (e) {
    e.preventDefault()

    const startX = e.clientX
    const startY = e.clientY
    const startWidth = stageWidth.value
    const startHeight = stageHeight.value

    const onMove = ev => {
      stageWidth.value = Math.max(320, startWidth + ev.clientX - startX)
      stageHeight.value = Math.max(200, startHeight + ev.clientY - startY)
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }

  // ---------- 事件日志 ----------
  const MAX_LOG_COUNT = 200
  const eventLogs = ref([])
  let logSeq = 0

  function summarizePayload (payload) {
    if (payload == null) return ''

    return JSON.stringify(payload, (key, value) => {
      if (key === 'record' && value && typeof value === 'object') return `#${value.id}`
      if (key === 'column' && value && typeof value === 'object') {
        return value.field ?? value.type ?? '(列)'
      }
      return value
    })
  }

  function logEvent (name, payload) {
    eventLogs.value.unshift({ seq: ++logSeq, name, detail: summarizePayload(payload) })

    if (eventLogs.value.length > MAX_LOG_COUNT) eventLogs.value.length = MAX_LOG_COUNT
  }

  // ---------- 组件事件处理器（S1 起接线；update:cell-value 就地改 record，见 A3 数据契约） ----------
  function onHeaderClick (column) {
    logEvent('header-click', { column })
  }

  function onCellClick (payload) {
    logEvent('cell-click', payload)
  }

  function onHeaderChecked (column, checked) {
    headerChecked.value.checked = checked

    // 批量就地改记录后经 recordsVersion 通道通知重绘（A3 数据契约②）
    records.value.forEach(record => {
      record.checked = checked
    })
    recordsVersion.value++

    logEvent('update:header-checked', { column, value: checked })
  }

  function onCellValueChange ({ record, recordIndex, column, value }) {
    record[column.field] = value

    if (column.type === 'check' && !value) headerChecked.value.checked = false

    logEvent('update:cell-value', { record, recordIndex, field: column.field, value })
  }

  function onSelectedRecord (record) {
    logEvent('update:selected-record', { record })
  }

  function onSelectedKeyChange (key) {
    selectedKey.value = key
    logEvent('update:selected-record-key', key)
  }

  function onOrderByChange (value) {
    orderBy.value = value
    logEvent('update:order-by', value)
  }

  function onColumnResize ({ column, width }) {
    logEvent('column-resize', { column, width })
  }

  // ---------- recordsVersion 异步变更夹具 ----------
  function onAsyncMutate () {
    setTimeout(() => {
      const target = records.value[0]
      target.memo = `异步修改 ${Date.now() % 1000}`
      recordsVersion.value++

      logEvent('recordsVersion++（异步就地改 records[0].memo）', {
        record: target,
        recordsVersion: recordsVersion.value
      })
    }, 300)
  }

  // recordsVersion 仅通知（20261105-measure-perf-apply B3 夹具）：不改数据，
  // 配合外部就地改值（如 multiline 场景 __ctStage().records[1].long10）观察
  // 行高是否随通知重估
  function onNotifyRecordsVersion () {
    recordsVersion.value++
    logEvent('recordsVersion++（仅通知，不改数据）', { recordsVersion: recordsVersion.value })
  }

  // ---------- 实例方法调试入口 ----------
  function onScrollToRecord () {
    const raw = scrollToInput.value.trim()
    if (raw === '') return

    const key = /^\d+$/.test(raw) ? Number(raw) : raw
    const instance = window.__canvasTable

    if (typeof instance?.scrollToRecord === 'function') instance.scrollToRecord(key)

    logEvent('scrollToRecord（调试按钮）', key)
  }

  function onRefreshTheme () {
    const instance = window.__canvasTable

    if (typeof instance?.refreshTheme === 'function') instance.refreshTheme()

    pollDebugPanel()
    logEvent('refreshTheme（调试按钮）')
  }

  function onPrintThemeSnapshot () {
    pollDebugPanel()
    logEvent('打印主题快照（调试按钮）')
  }

  // ---------- 树排序成本测量夹具（问题 8 A 案，A8 附件实测来源） ----------
  // 程序化设 orderBy 走真实管线（computed → 父重渲染 → 子 props 更新 → watch 内同步
  // relayout + redraw）；applyOrder 拷贝单独计时。运行场景 = 树场景（A8 断言上下文）。
  async function onMeasureTreeSort () {
    // ① 先复位：若当前已是 name:asc，computed 不重算、prop 不变、不触发 watch，
    //    lastRelayout/lastPaint 会是上次旧值 → 复位归零后等一 tick
    orderBy.value = ''
    await nextTick()

    // ② 纯排序 + 拷贝耗时（显式传 order，与 orderBy ref 状态无关）
    const t0 = performance.now()
    applyOrder(treeRecords, 'name:asc')
    const sortMs = performance.now() - t0

    // ③ 设 orderBy 触发真实管线；两次 tick 覆盖跨 tick 情况
    orderBy.value = 'name:asc'
    await nextTick()
    await nextTick()

    // ④ 有效性判据（先于读数字）：舞台数据确实已按 name 升序，lastRelayout/lastPaint
    //    才是本次的产物；未生效附 stale 中止（不得记 0）。不可用 lastRelayout 对象
    //    引用判新——getLayoutInfo() 每次 {...} 展开返回新对象，引用恒不同。
    const stageRows = window.__ctStage?.()?.records
    const sorted = Array.isArray(stageRows) && stageRows.length > 1 &&
      stageRows.every((row, i) =>
        i === 0 ||
        String(row.name).localeCompare(String(stageRows[i - 1].name)) >= 0
      )

    if (!sorted) {
      logEvent('树排序成本', { sortMs, stale: true })
      return
    }

    // ⑤ 回读管线耗时
    const layout = window.__canvasTable?.getLayoutInfo?.() ?? null

    logEvent('树排序成本', {
      sortMs,
      relayoutMs: layout?.lastRelayout?.elapsed ?? null,
      paintMs: layout?.lastPaint?.elapsed ?? null
    })
  }

  // ---------- 调试面板：重绘统计 / 主题快照（轮询实例，未接入时显示占位） ----------
  const debugStats = ref({ available: false, repaintCount: 0, lastPaint: null, lastRelayout: null })
  const themeSnapshotText = ref('（组件实例未就绪：S1 接入后显示主题快照）')

  let lastPaintKey = ''
  let statsTimer = 0

  const lastPaintText = computed(() =>
    debugStats.value.lastPaint ? JSON.stringify(debugStats.value.lastPaint) : '—')

  const lastRelayoutText = computed(() =>
    debugStats.value.lastRelayout ? JSON.stringify(debugStats.value.lastRelayout) : '—')

  function readInstance () {
    const instance = window.__canvasTable

    let layout = null
    let snapshot = null

    try {
      layout = typeof instance?.getLayoutInfo === 'function' ? instance.getLayoutInfo() : null
      snapshot =
        typeof instance?.getThemeSnapshot === 'function' ? instance.getThemeSnapshot() : null
    } catch {
      layout = null
      snapshot = null
    }

    return { layout, snapshot }
  }

  function pollDebugPanel () {
    const { layout, snapshot } = readInstance()

    const lastPaint = layout?.lastPaint ?? null

    if (lastPaint) {
      const key = JSON.stringify(lastPaint)

      if (key !== lastPaintKey) {
        lastPaintKey = key
        debugStats.value.repaintCount++
      }
    }

    debugStats.value.available = layout != null
    debugStats.value.lastPaint = lastPaint
    debugStats.value.lastRelayout = layout?.lastRelayout ?? null

    const text = snapshot ? JSON.stringify(snapshot, null, 2) : ''
    if (text && text !== themeSnapshotText.value) themeSnapshotText.value = text
  }

  // ---------- 自检（模块断言 + 数据生成器断言） ----------
  const selfCheckResults = ref([])

  const selfCheckSummary = computed(() => {
    const total = selfCheckResults.value.length
    const passed = selfCheckResults.value.filter(result => result.passed).length

    return { total, passed, failed: total - passed }
  })

  const dataChecks = [
    {
      name: '数据生成器：生成 100000 行',
      fn: () => {
        const rows = records.value

        if (!Array.isArray(rows) || rows.length !== RECORD_COUNT) {
          throw new Error(`实际行数 ${rows?.length} ≠ ${RECORD_COUNT}`)
        }

        return `${RECORD_COUNT} 行`
      }
    },
    {
      name: '数据生成器：keyField(id) 唯一且从 1 连续递增',
      fn: () => {
        const rows = records.value
        const first = rows[0]
        const last = rows[rows.length - 1]

        if (first.id !== 1 || last.id !== RECORD_COUNT) {
          throw new Error(`首行 id=${first.id}，末行 id=${last.id}`)
        }

        return `首行 #${first.id}，末行 #${last.id}`
      }
    },
    {
      name: '数据生成器：字段齐全且取值域正确（抽样首/中/末行）',
      fn: () => {
        const rows = records.value
        const fields = [
          'id', 'name', 'status', 'count', 'amount',
          'date', 'memo', 'active', 'checked', 'level', 'empty'
        ]
        const sampleIndexes = [0, Math.floor(rows.length / 2), rows.length - 1]

        for (const i of sampleIndexes) {
          const record = rows[i]

          for (const field of fields) {
            if (!(field in record)) throw new Error(`行 ${i} 缺字段 ${field}`)
          }

          if (!(record.status in STATUS_MAPPINGS)) {
            throw new Error(`行 ${i} status=${record.status} 不在 mappings 取值域`)
          }

          if (record.empty !== null) throw new Error(`行 ${i} empty 应为 null（空值占位列）`)
        }

        return `抽样 ${sampleIndexes.length} 行（#1 / #${sampleIndexes[1] + 1} / #${rows.length}）`
      }
    },
    {
      name: 'DOM 版参照数据：同数据源前 20 行',
      fn: () => {
        const rows = referenceRecords.value

        if (rows.length !== Math.min(20, displayRecords.value.length)) {
          throw new Error(`参照行数 ${rows.length} 与预期不符`)
        }

        return `${rows.length} 行`
      }
    }
  ]

  function runSelfChecks () {
    selfCheckResults.value = runChecks(dataChecks)
  }

  onMounted(() => {
    // S1：组件实例就位，整体替换 G0 占位对象（04-impl-G0.md 偏离 3 契约）
    window.__canvasTable = canvasTableRef.value ?? window.__canvasTable

    runSelfChecks()
    pollDebugPanel()
    statsTimer = setInterval(pollDebugPanel, 200)
  })

  onUnmounted(() => {
    clearInterval(statsTimer)
  })
</script>

<style>
  .ct-stage {
    position: relative;
    border: 1px solid var(--mu-border-color-normal);
    background: var(--mu-bg-normal);
  }

  .ct-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;

    width: 100%;
    height: 100%;

    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-muted);
  }

  .ct-resize-handle {
    cursor: nwse-resize;

    position: absolute;
    right: 0;
    bottom: 0;

    width: 16px;
    height: 16px;
  }

  /* 右下三角 grip（R1/人工 3 意见 3）：视觉挂 ::after 伪元素——clip-path 若直接
     挂元素本体会同步裁剪指针命中区（16×16 方形缩为三角形），伪元素方案视觉与
     命中区解耦；色仍取 --mu-* 变量，透明度 0.5 不变 */
  .ct-resize-handle::after {
    content: '';

    position: absolute;
    inset: 0;

    opacity: 0.5;
    background: var(--mu-primary-color);
    clip-path: polygon(100% 0, 100% 100%, 0 100%);
  }

  .ct-empty-slot {
    padding: 24px;
    color: var(--mu-text-color-subtle);
  }

  .ct-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 20px;
    align-items: center;
  }

  .ct-control {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    font-size: var(--mu-font-size-small);
  }

  .ct-input--number {
    width: 130px;
  }

  .ct-state {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;

    margin-top: 12px;

    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-muted);
  }

  .ct-debug {
    display: grid;
    grid-template-columns: minmax(320px, 1.2fr) minmax(260px, 1fr) minmax(260px, 1fr);
    gap: 16px;
    align-items: start;
  }

  .ct-debug__block {
    padding: 10px;
    border: 1px solid var(--mu-border-color-soft);
    border-radius: 4px;
  }

  .ct-debug__header {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;

    margin-bottom: 8px;

    font-weight: 500;
  }

  .ct-check-list {
    display: flex;
    flex-direction: column;
    gap: 4px;

    margin: 0;
    padding: 0;

    font-size: var(--mu-font-size-small);
    list-style: none;
  }

  .ct-check-item {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: baseline;
  }

  .ct-check-item--pass .ct-check-item__mark {
    color: var(--mu-success-color);
  }

  .ct-check-item--fail .ct-check-item__mark {
    color: var(--mu-danger-color);
  }

  .ct-check-item__module {
    color: var(--mu-text-color-muted);
  }

  .ct-check-item__detail {
    color: var(--mu-text-color-muted);
  }

  .ct-check-item--fail .ct-check-item__detail {
    color: var(--mu-danger-color);
  }

  .ct-kv {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 4px 12px;
    font-size: var(--mu-font-size-small);
  }

  .ct-kv > span:nth-child(odd) {
    color: var(--mu-text-color-muted);
  }

  .ct-kv__code {
    font-family: monospace;
    word-break: break-all;
  }

  .ct-snapshot {
    overflow: auto;

    max-height: 220px;
    margin: 0;

    font-family: monospace;
    font-size: var(--mu-font-size-small);
    white-space: pre-wrap;
  }

  .ct-event-log {
    overflow: auto;

    max-height: 260px;
    margin: 0;
    padding: 0;

    font-family: monospace;
    font-size: var(--mu-font-size-small);
    list-style: none;
  }

  .ct-event-log__item {
    display: flex;
    gap: 10px;
    padding: 2px 0;
  }

  .ct-event-log__seq {
    flex: none;
    color: var(--mu-text-color-muted);
  }

  .ct-event-log__name {
    flex: none;
    font-weight: 500;
  }

  .ct-event-log__detail {
    color: var(--mu-text-color-muted);
    word-break: break-all;
  }
</style>
