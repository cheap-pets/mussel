<template>
  <div class="mu-button-group">
    <slot />
  </div>
</template>

<script setup>
  import './button-group.scss'

  import { provide, watchEffect } from 'vue'
  import {
    baseButtonProps,
    buttonProps,
    deprecatedColorProps,
    resolveDeprecatedColor
  } from './button'

  defineOptions({ name: 'MusselButtonGroup' })

  const props = defineProps({
    disabled: Boolean,
    ...deprecatedColorProps,
    color: baseButtonProps.color,
    pill: Boolean,
    size: buttonProps.size,
    buttonStyle: {
      type: String,
      validator: v => ['normal', 'outline'].includes(v)
    }
  })

  watchEffect(() => {
    if (!props.color) resolveDeprecatedColor(props, 'ButtonGroup')
  })

  provide('buttonGroup', props)
</script>
