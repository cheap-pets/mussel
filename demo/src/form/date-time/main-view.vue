<template>
  <demo-page path="form/date-time">
    <demo-section
      title="基础用法"
      note="4 个组件均初值 null + clearable：date / date-range 选完即提交收起；time 点「确定」提交；datetime 点日期不收起，调时间后点「确定」提交，点外部丢弃草稿"
      :code="basicCode"
      vertical>
      <div class="date-time-grid">
        <div class="date-time-item">
          <span class="demo-label">DateInput</span>
          <mu-date-input
            v-model="basicDate"
            clearable
            placeholder="选择日期"
            style="width: 240px" />
          <span class="demo-log">值：{{ formatValue(basicDate) }}</span>
        </div>
        <div class="date-time-item">
          <span class="demo-label">DateRangeInput</span>
          <mu-date-range-input
            v-model="basicRange"
            clearable
            placeholder="选择日期范围"
            style="width: 300px" />
          <span class="demo-log">值：{{ formatRange(basicRange) }}</span>
        </div>
        <div class="date-time-item">
          <span class="demo-label">TimeInput（second-step=15）</span>
          <mu-time-input
            v-model="basicTime"
            :second-step="15"
            clearable
            placeholder="时分秒"
            style="width: 200px" />
          <span class="demo-log">值：{{ basicTime || 'null' }}</span>
        </div>
        <div class="date-time-item">
          <span class="demo-label">DatetimeInput</span>
          <mu-datetime-input
            v-model="basicDatetime"
            clearable
            placeholder="选择日期时间"
            style="width: 240px" />
          <span class="demo-log">值：{{ formatValue(basicDatetime, true) }}</span>
        </div>
      </div>
    </demo-section>

    <demo-section
      title="日期选择类型与周起始日"
      note="type 为 week / month / quarter / year 时面板与「本周 / 本月 / 本季度 / 本年」入口随之变化；末项 week-starts-on=1 以周一为首列">
      <mu-date-input
        v-model="week"
        type="week"
        format="yyyy-MM-Ww"
        placeholder="周（yyyy-MM-Ww）"
        style="width: 240px" />
      <mu-date-input
        v-model="month"
        type="month"
        placeholder="月"
        style="width: 240px" />
      <mu-date-input
        v-model="quarter"
        type="quarter"
        placeholder="季度"
        style="width: 240px" />
      <mu-date-input
        v-model="year"
        type="year"
        placeholder="年"
        style="width: 240px" />
      <mu-date-input
        v-model="mondayFirst"
        :week-starts-on="1"
        placeholder="周一为一周开始"
        style="width: 240px" />
    </demo-section>

    <demo-section
      title="时间精度与步进"
      note="步进为 0 隐藏对应列：second-step=0 显示时:分（面板 376px），minute-step=0 且 second-step=0 仅显示小时（面板 324px），输入框 format 同步简化"
      vertical>
      <div class="demo-row">
        <span class="demo-label">TimeInput</span>
        <mu-time-input
          v-model="timeHm"
          :second-step="0"
          format="HH:mm"
          placeholder="HH:mm"
          style="width: 200px" />
        <mu-time-input
          v-model="timeHour"
          :minute-step="0"
          :second-step="0"
          format="HH"
          placeholder="HH"
          style="width: 200px" />
      </div>
      <div class="demo-row">
        <span class="demo-label">DatetimeInput</span>
        <mu-datetime-input
          v-model="datetimeHm"
          :second-step="0"
          placeholder="yyyy-MM-dd HH:mm"
          style="width: 240px" />
        <mu-datetime-input
          v-model="datetimeHour"
          :minute-step="0"
          :second-step="0"
          placeholder="yyyy-MM-dd HH"
          style="width: 240px" />
      </div>
    </demo-section>

    <demo-section
      title="格式化与字符串值"
      note="value-type=string 时 v-model 为字符串，value-format 决定数据值格式（yyyy-MM-dd），format 只决定输入框显示格式（yyyy/MM/dd）"
      vertical>
      <div class="demo-row">
        <span class="demo-label">DateInput</span>
        <mu-date-input
          v-model="dateStr"
          value-type="string"
          value-format="yyyy-MM-dd"
          format="yyyy/MM/dd"
          placeholder="yyyy/MM/dd"
          style="width: 240px" />
        <span class="demo-log">数据值：{{ dateStr ?? 'null' }}</span>
      </div>
      <div class="demo-row">
        <span class="demo-label">DateRangeInput</span>
        <mu-date-range-input
          v-model="rangeStr"
          value-type="string"
          value-format="yyyy-MM-dd"
          format="yyyy/MM/dd"
          placeholder="yyyy/MM/dd"
          style="width: 300px" />
        <span class="demo-log">数据值：{{ formatRange(rangeStr) }}</span>
      </div>
      <div class="demo-row">
        <span class="demo-label">DatetimeInput</span>
        <mu-datetime-input
          v-model="datetimeStr"
          value-type="string"
          value-format="yyyy-MM-dd HH:mm:ss"
          format="yyyy/MM/dd HH:mm:ss"
          placeholder="yyyy/MM/dd HH:mm:ss"
          style="width: 280px" />
        <span class="demo-log">数据值：{{ datetimeStr ?? 'null' }}</span>
      </div>
    </demo-section>

    <demo-section
      title="可选范围（min / max）"
      note="统一限制 2026-10-01 ~ 2026-10-31：范围外日期置灰不可选；datetime-input 仅按日期限制（10 月内时段均可选，「今日」在范围外禁用）；末行预置越界起点不拦截另一侧选择"
      vertical>
      <div class="demo-row">
        <span class="demo-label">DateInput</span>
        <mu-date-input
          v-model="limitedDate"
          :min="minDate"
          :max="maxDate"
          clearable
          placeholder="2026-10-01 ~ 2026-10-31"
          style="width: 240px" />
      </div>
      <div class="demo-row">
        <span class="demo-label">DateRangeInput</span>
        <mu-date-range-input
          v-model="limitedRange"
          :min="minDate"
          :max="maxDate"
          clearable
          placeholder="2026-10-01 ~ 2026-10-31"
          style="width: 300px" />
      </div>
      <div class="demo-row">
        <span class="demo-label">DatetimeInput</span>
        <mu-datetime-input
          v-model="limitedDatetime"
          :min="minDate"
          :max="maxDate"
          clearable
          placeholder="2026-10-01 ~ 2026-10-31"
          style="width: 240px" />
      </div>
      <div class="demo-row">
        <span class="demo-label">含越界起点</span>
        <mu-date-range-input
          v-model="outOfBoundsRange"
          :min="minDate"
          :max="maxDate"
          clearable
          style="width: 300px" />
        <span class="demo-log">值：{{ formatRange(outOfBoundsRange) }}</span>
      </div>
    </demo-section>

    <demo-section
      title="表单校验联动"
      note="mu-form 必填校验：清空后约 300ms 自动触发字段重校验报错；重新选择、点「确定」或「现在」后校验错误自动消除；「校验」按钮手动执行 validate()"
      vertical>
      <mu-form
        ref="formRef"
        :model="formModel"
        :rules="formRules"
        label-width="80px"
        label-align="right"
        class="date-time-form">
        <mu-form-field label="日期" prop="date" required>
          <mu-date-input
            v-model="formModel.date"
            clearable
            placeholder="必填"
            style="width: 240px" />
        </mu-form-field>
        <mu-form-field label="时间" prop="time" required>
          <mu-time-input
            v-model="formModel.time"
            clearable
            placeholder="必填"
            style="width: 240px" />
        </mu-form-field>
        <mu-form-field label="日期时间" prop="datetime" required>
          <mu-datetime-input
            v-model="formModel.datetime"
            clearable
            placeholder="必填"
            style="width: 240px" />
        </mu-form-field>
      </mu-form>
      <div class="demo-row">
        <mu-button caption="校验" color="primary" @click="onValidate" />
        <mu-button caption="重置校验" @click="onResetValidation" />
        <span class="demo-log">校验结果：{{ validateResult }}</span>
      </div>
    </demo-section>

    <demo-section
      title="边界与回归"
      note="收起期间外部改值后再展开时间轮重定位；164px 窄 time-input 不裁切；半选与禁用态"
      regression
      vertical>
      <div class="demo-row">
        <span class="demo-label">外部改值与窄宽</span>
        <mu-datetime-input
          v-model="externalDatetime"
          style="width: 240px" />
        <mu-button caption="设为今天 14:30" @click="setToday1430" />
        <mu-time-input
          v-model="narrowTime"
          style="width: 164px" />
        <span class="demo-log">164px time-input 值：{{ narrowTime || 'null' }}</span>
      </div>
      <div class="demo-row">
        <span class="demo-label">范围半选</span>
        <mu-date-range-input
          v-model="halfRange"
          style="width: 300px" />
        <span class="demo-log">值：{{ formatRange(halfRange) }}</span>
      </div>
      <div class="demo-row">
        <span class="demo-label">禁用态</span>
        <mu-date-input v-model="disabledDate" disabled style="width: 200px" />
        <mu-datetime-input v-model="disabledDatetime" disabled style="width: 220px" />
      </div>
    </demo-section>
  </demo-page>
</template>

<script setup>
  import { ref, reactive } from 'vue'

  import DemoPage from '../../common/demo-page.vue'
  import DemoSection from '../../common/demo-section.vue'

  const basicCode = `<mu-date-input v-model="basicDate" clearable />
<mu-date-range-input v-model="basicRange" clearable />
<mu-time-input v-model="basicTime" :second-step="15" clearable />
<mu-datetime-input v-model="basicDatetime" clearable />`

  const basicDate = ref(null)
  const basicRange = ref(null)
  const basicTime = ref(null)
  const basicDatetime = ref(null)

  const week = ref(null)
  const month = ref(null)
  const quarter = ref(null)
  const year = ref(null)
  const mondayFirst = ref(null)

  const timeHm = ref(null)
  const timeHour = ref(null)
  const datetimeHm = ref(null)
  const datetimeHour = ref(null)

  const dateStr = ref(null)
  const rangeStr = ref(null)
  const datetimeStr = ref(null)

  const minDate = new Date(2026, 9, 1)
  const maxDate = new Date(2026, 9, 31)

  const limitedDate = ref(null)
  const limitedRange = ref(null)
  const limitedDatetime = ref(null)
  const outOfBoundsRange = ref({ startDate: new Date(2026, 8, 25), endDate: null })

  const formRef = ref()
  const validateResult = ref('未校验')
  const formModel = reactive({ date: null, time: null, datetime: null })
  const formRules = {
    date: 'required',
    time: 'required',
    datetime: 'required'
  }

  const externalDatetime = ref(new Date(2026, 11, 25, 9, 0, 0))
  const narrowTime = ref('09:30:00')
  const halfRange = ref({ startDate: new Date(2026, 11, 20), endDate: null })

  const disabledDate = ref(new Date(2026, 11, 25))
  const disabledDatetime = ref(new Date(2026, 11, 25, 14, 30, 0))

  function onValidate () {
    validateResult.value = JSON.stringify(formRef.value.validate())
  }

  function onResetValidation () {
    formRef.value.resetValidation()
    validateResult.value = '已重置'
  }

  function setToday1430 () {
    const now = new Date()

    externalDatetime.value = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 30, 0)
  }

  function formatValue (value, withTime = false) {
    if (!value) return 'null'
    if (!(value instanceof Date)) return String(value)

    const pad = n => String(n).padStart(2, '0')
    const datePart = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`

    return withTime
      ? `${datePart} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
      : datePart
  }

  function formatRange (value) {
    if (!value) return 'null'

    return `${formatValue(value.startDate)} ~ ${value.endDate ? formatValue(value.endDate) : 'null'}`
  }
</script>

<style>
  .date-time-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .date-time-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    align-items: flex-start;
  }

  .date-time-form {
    max-width: 420px;
  }

  .demo-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }

  .demo-label {
    flex: none;
    min-width: 140px;
    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-subtle);
  }

  .demo-log {
    font-size: var(--mu-font-size-small);
    color: var(--mu-text-color-muted);
  }
</style>
