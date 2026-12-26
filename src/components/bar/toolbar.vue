<template>
  <div class="mu-toolbar">
    <slot />
  </div>
</template>

<script setup>
  import './toolbar.scss'

  import { toRef, provide } from 'vue'
  import { BUTTON_STYLES } from '../button/button'

  defineOptions({ name: 'MusselToolbar' })

  const props = defineProps({
    toolSize: {
      type: String,
      validator: v => ['small', 'normal'].includes(v)
    },
    defaultButtonStyle: {
      type: String,
      validator: v => BUTTON_STYLES.includes(v)
    }
  })

  provide('toolSize', toRef(props, 'toolSize'))
  provide('defaultButtonStyle', toRef(props, 'defaultButtonStyle'))
</script>
