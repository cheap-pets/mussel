<template>
  <button
    type="button"
    :class="['mu-button', colorClass, extraClass]"
    :active="active || null"
    :disabled="isDisabled"
    @keydown="onButtonKeydown"
    @click="onClick">
    <slot>
      <mu-icon v-if="icon" :icon="icon" />
      <span v-if="caption">{{ caption }}</span>
    </slot>
  </button>
</template>

<script setup>
  import { buttonProps, onButtonKeydown, useButton } from './button'

  defineOptions({ name: 'MusselButton' })

  const active = defineModel('active', { type: Boolean })

  const props = defineProps({
    ...buttonProps,
    icon: String,
    caption: String
  })

  const {
    isDisabled,
    colorClass,
    extraClass
  } = useButton(props)

  function onClick () {
    if (props.toggle) active.value = !active.value
  }
</script>
