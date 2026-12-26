import './button.scss'

import { inject, computed } from 'vue'
import { warn } from '../../utils/warn'

export const BUTTON_COLORS = ['normal', 'primary', 'secondary', 'danger']
export const BUTTON_SIZES = ['small', 'normal', 'large']
export const BUTTON_STYLES = ['normal', 'outline', 'text', 'link']

const DEPRECATED_COLORS = ['primary', 'secondary', 'danger']

export const baseButtonProps = {
  disabled: Boolean,
  toggle: Boolean,
  color: {
    type: String,
    validator: v => BUTTON_COLORS.includes(v)
  }
}

export const deprecatedColorProps = {
  primary: Boolean,
  secondary: Boolean,
  danger: Boolean
}

export const buttonProps = {
  ...baseButtonProps,
  ...deprecatedColorProps,
  pill: Boolean,
  size: {
    type: String,
    validator: v => BUTTON_SIZES.includes(v)
  },
  buttonStyle: {
    type: String,
    validator: v => BUTTON_STYLES.includes(v)
  }
}

export const toolButtonProps = {
  ...baseButtonProps,
  size: {
    type: String,
    validator: v => ['small', 'normal'].includes(v)
  }
}

export function resolveDeprecatedColor (source, component, shouldWarn = true) {
  const color = DEPRECATED_COLORS.find(key => source?.[key])

  if (color && shouldWarn) {
    warn({
      component,
      message:
        'props primary/secondary/danger are deprecated and will be removed in future versions. ' +
        'Use color="primary/secondary/danger" instead.'
    })
  }

  return color
}

export function onButtonKeydown (event) {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
  }
}

export function useButton (props, options = {}) {
  const { componentName = 'Button', fixedStyle, active } = options

  const group = inject('buttonGroup', null)
  const toolSize = inject('toolSize', {})
  const defaultButtonStyle = inject('defaultButtonStyle', {})

  const isDisabled = computed(() =>
    props.disabled || group?.disabled || null
  )

  function resolveClassName (value) {
    return value && value !== 'normal' && `mu-button--${value}`
  }

  const colorClass = computed(() => {
    const ownColor = props.color || resolveDeprecatedColor(props, componentName)
    const groupColor = group && (group.color || resolveDeprecatedColor(group, 'ButtonGroup', false))

    return resolveClassName(ownColor || groupColor)
  })

  const resolvedStyle = computed(() => {
    const fallback = group ? null : defaultButtonStyle?.value

    return fixedStyle || props.buttonStyle || group?.buttonStyle || fallback
  })

  const resolvedSize = computed(() => {
    const size = props.size || group?.size || toolSize?.value

    return fixedStyle && size === 'large' ? 'normal' : size
  })

  const extraClass = computed(() => {
    const pill = !fixedStyle && (props.pill || group?.pill) && resolvedStyle.value !== 'link'

    return [
      resolveClassName(resolvedSize.value),
      resolveClassName(resolvedStyle.value),
      resolveClassName(pill && 'pill')
    ].filter(Boolean)
  })

  function onClick () {
    if (props.toggle && active) active.value = !active.value
  }

  return {
    isDisabled,
    colorClass,
    extraClass,
    onClick
  }
}
