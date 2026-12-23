import './button.scss'

import { inject, computed } from 'vue'
import { warn } from '../../utils/warn'

const baseButtonProps = {
  disabled: Boolean,
  toggle: Boolean,
  color: {
    type: String,
    validator: v => ['normal', 'primary', 'secondary', 'danger'].includes(v)
  }
}

const deprecatedColorProps = {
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
    validator: v => ['small', 'normal', 'large'].includes(v)
  },
  buttonStyle: {
    type: String,
    validator: v => ['normal', 'outline', 'text', 'link'].includes(v)
  }
}

export const toolButtonProps = {
  ...baseButtonProps,
  size: {
    type: String,
    validator: v => ['small', 'normal'].includes(v)
  }
}

export function onButtonKeydown (event) {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
  }
}

export function useButton (props, options = {}) {
  const { componentName = 'Button', fixedStyle } = options

  const group = inject('buttonGroup', null)
  const toolSize = !group && inject('toolSize', {})
  const defaultButtonStyle = !group && inject('defaultButtonStyle', {})

  const isDisabled = computed(() =>
    props.disabled || group?.disabled || null
  )

  function resolveClassName (value) {
    return value && value !== 'normal' && `mu-button--${value}`
  }

  const colorClass = computed(() => {
    function resolve (source, component) {
      if (!source) return null
      if (source.color) return source.color

      const color =
        ['primary', 'secondary', 'danger'].find(key => source[key])

      if (color) {
        warn({
          component,
          message:
            'props primary/secondary/danger are deprecated and will be removed in future versions. ' +
            'Use color="primary/secondary/danger" instead.'
        })
      }

      return color
    }

    return resolveClassName(
      resolve(props, componentName) || resolve(group, 'ButtonGroup')
    )
  })

  const extraClass = computed(() => {
    let { size, buttonStyle, pill } = group || props

    size ||= toolSize.value
    buttonStyle = fixedStyle || buttonStyle || defaultButtonStyle.value

    if (fixedStyle) {
      pill = false

      if (size === 'large') size = 'normal'
    }

    return [
      resolveClassName(size),
      resolveClassName(buttonStyle),
      resolveClassName(pill && buttonStyle !== 'link' && 'pill')
    ].filter(Boolean)
  })

  return {
    isDisabled,
    colorClass,
    extraClass
  }
}
