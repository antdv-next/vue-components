import type { CSSProperties } from 'vue'
import { classNames } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { useInjectSlider } from '../context'
import { getDirectionStyle } from '../util'

export interface DotProps {
  prefixCls: string
  value: number
  style?: CSSProperties | ((dotValue: number) => CSSProperties)
  activeStyle?: CSSProperties | ((dotValue: number) => CSSProperties)
}

const Dot = defineComponent<DotProps>(
  (props, { attrs }) => {
    const sliderContext = useInjectSlider()
    return () => {
      const { min, max, direction, included, includedStart, includedEnd } = sliderContext.value
      const { prefixCls, value, activeStyle } = toRaw(props)

      const dotClassName = `${prefixCls}-dot`
      const active = included && includedStart <= value && value <= includedEnd

      // ============================ Offset ============================
      let mergedStyle: CSSProperties = {
        ...getDirectionStyle(direction, value, min, max),
      }

      if (active) {
        mergedStyle = {
          ...mergedStyle,
          ...(typeof activeStyle === 'function' ? activeStyle(value) : activeStyle),
        }
      }

      return (
        <span
          class={classNames(dotClassName, { [`${dotClassName}-active`]: active })}
          style={{ ...mergedStyle, ...attrs.style as CSSProperties }}
        />
      )
    }
  },
)
export default Dot
