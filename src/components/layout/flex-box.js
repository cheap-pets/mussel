export default {
  props: {
    inline: Boolean,
    flexReverse: Boolean,
    gap: {
      type: String,
      validator: v => !v || ['none', 'half', '1x', '2x', '3x', '4x'].includes(v)
    },
    flexWrap: {
      type: [Boolean, String],
      validator: v => !v || [true, 'nowrap', 'wrap', 'wrap-reverse'].includes(v)
    },
    flexCenter: Boolean,
    alignItems: {
      type: String,
      validator: v => !v || ['center', 'start', 'end', 'baseline', 'stretch', 'flex-start', 'flex-end'].includes(v)
    },
    justifyContent: {
      type: String,
      validator: v => !v || [
        'start', 'end', 'left', 'right', 'baseline', 'center', 'stretch',
        'flex-start', 'flex-end', 'space-around', 'space-between', 'space-evenly'
      ].includes(v)
    }
  },
  computed: {
    cls () {
      const result = [this.inline ? 'inline-flex' : 'flex']
      const direction = this.$options.direction

      result.push(
        this.flexReverse && ['row', 'col'].includes(direction)
          ? `flex-${direction}-reverse`
          : `flex-${direction}`
      )

      if (this.gap) {
        result.push(`gap-${this.gap}`)
      }

      if (this.flexCenter) {
        result.push('flex-center')
      } else {
        if (this.alignItems) {
          result.push(`items-${this.alignItems}`)
        }

        if (this.justifyContent) {
          const value = this.justifyContent
            .replace(/^space-/, '')
            .replace(/^left$/, 'start')
            .replace(/^right$/, 'end')

          result.push(`justify-${value}`)
        }
      }

      if (this.flexWrap) {
        result.push(this.flexWrap === true ? 'flex-wrap' : `flex-${this.flexWrap}`)
      }

      return result
    }
  }
}
