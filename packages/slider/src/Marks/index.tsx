import type { CSSProperties } from 'vue'
import { classNames } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { useInjectSlider } from '../context'
import Mark from './Mark'

export interface MarkObj {
  style?: CSSProperties
  label?: any
}

export interface InternalMarkObj extends MarkObj {
  value: number
}

export interface MarksProps {
  prefixCls: string
  marks?: InternalMarkObj[]
  onClick?: (value: number) => void
}

const Marks = defineComponent<MarksProps>(
  (props, { emit, slots }) => {
    const sliderContext = useInjectSlider()
    return () => {
      const { prefixCls, marks = [] } = toRaw(props)
      const { classNames: semanticCls, styles } = sliderContext.value

      const markPrefixCls = `${prefixCls}-mark`

      // Not render mark if empty
      if (!marks.length) {
        return null
      }

      return (
        <div class={classNames(markPrefixCls, semanticCls?.marks)} style={styles?.marks}>
          {marks.map(({ value, style, label }) => (
            <Mark key={value} prefixCls={markPrefixCls} style={style} value={value} onClick={() => emit('click', value)}>
              {slots.mark?.({ point: value, label }) || label}
            </Mark>
          ))}
        </div>
      )
    }
  },
)

export default Marks
