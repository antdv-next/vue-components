import type { CSSProperties } from 'vue'
import { defineComponent, toRaw } from 'vue'

export default defineComponent({
  props: {
    prefixCls: String,
  },
  inheritAttrs: false,
  setup(props, { attrs, slots }) {
    return () => {
      const { prefixCls } = toRaw(props)
      return (
        <div
          class={`${prefixCls}-palette`}
          style={{
            position: 'relative',
            ...attrs.style as CSSProperties,
          }}
        >
          {slots.default?.()}
        </div>
      )
    }
  },
})
