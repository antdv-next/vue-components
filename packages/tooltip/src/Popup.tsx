import type { CSSProperties } from 'vue'
import type { TooltipProps } from './Tooltip'
import { clsx } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'

export interface ContentProps {
  prefixCls?: string
  id?: string
  classNames?: TooltipProps['classNames']
  styles?: TooltipProps['styles']
  className?: string
  style?: CSSProperties
}

const Popup = defineComponent<ContentProps>(
  (props, { slots }) => {
    return () => {
      const { prefixCls, id, classNames, styles, className, style } = toRaw(props)
      const children = slots?.default?.()
      return (
        <div
          id={id}
          class={clsx(`${prefixCls}-container`, classNames?.container, className)}
          style={{ ...styles?.container, ...style }}
          role="tooltip"
        >
          {children}
        </div>
      )
    }
  },
  { name: 'VCPopup' },
)

export default Popup
