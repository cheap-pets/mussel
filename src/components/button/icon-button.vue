<template>
  <button
    type="button"
    class="mu-button mu-icon-button"
    :class="[colorClass, extraClass]"
    :active="active || null"
    :disabled="isDisabled"
    @keydown="onButtonKeydown"
    @click="onClick">
    <mu-icon v-if="icon" :icon="icon" :animation="animation" />
  </button>
</template>

<script setup>
  import { buttonProps, onButtonKeydown, useButton } from './button'

  defineOptions({ name: 'MusselIconButton' })

  const active = defineModel('active', { type: Boolean })
  const props = defineProps({ ...buttonProps, icon: String, animation: String })

  const {
    isDisabled,
    colorClass,
    extraClass,
    onClick
  } = useButton(props, { componentName: 'IconButton', active })
</script>
