<template>
  <button
    type="button"
    class="mu-button mu-tool-button"
    :class="[colorClass, extraClass, { 'mu-tool-button--icon-only': isIconOnly }]"
    :active="active || null"
    :disabled="isDisabled"
    @keydown="onButtonKeydown"
    @click="onClick">
    <mu-icon v-if="icon" :icon="icon" />
    <span v-if="caption">{{ caption }}</span>
  </button>
</template>

<script setup>
  import { computed } from 'vue'

  import { onButtonKeydown, toolButtonProps, useButton } from './button'

  defineOptions({ name: 'MusselToolButton' })

  const active = defineModel('active', { type: Boolean })

  const props = defineProps({
    ...toolButtonProps,
    icon: String,
    caption: String
  })

  const {
    isDisabled,
    colorClass,
    extraClass
  } = useButton(props, { componentName: 'ToolButton', fixedStyle: 'text' })

  const isIconOnly = computed(() => Boolean(props.icon && !props.caption))

  function onClick () {
    if (props.toggle) active.value = !active.value
  }
</script>
