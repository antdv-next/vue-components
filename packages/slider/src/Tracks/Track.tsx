import type { CSSProperties, PropType } from 'vue'
import type { OnStartMove } from '../interface'
import { classNames as cls } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import { useInjectSlider } from '../context'
import { getOffset } from '../util'

export interface TrackProps {
  prefixCls: string
  /** Replace with origin prefix concat className */
  replaceCls?: string
  start: number
  end: number
  index: number
  onStartMove?: OnStartMove
  dragDisabled?: boolean
}

const Track = defineComponent({
  name: 'Track',
  props: {
    prefixCls: { type: String, required: true },
    replaceCls: { type: String },
    start: { type: Number, required: true },
    end: { type: Number, required: true },
    index: { type: Number, default: () => null },
    onStartMove: { type: Function as PropType<OnStartMove> },
    dragDisabled: { type: Boolean },
  },
  setup(props, { attrs }) {
    const sliderContext = useInjectSlider()

    // ============================ Events ============================
    const onInternalStartMove = (e: MouseEvent | TouchEvent) => {
      if (props.dragDisabled) {
        // Don't let a blocked track drag start a single-handle drag on the slider.
        e.stopPropagation()
        return
      }
      if (!sliderContext.value.disabled && props.onStartMove) {
        props.onStartMove(e, -1)
      }
    }

    // ============================ Render ============================
    return () => {
      const { prefixCls, index, onStartMove, dragDisabled, replaceCls, start, end } = toRaw(props)
      const { direction, min, max, range, classNames } = sliderContext.value

      const offsetStart = getOffset(start, min, max)
      const offsetEnd = getOffset(end, min, max)

      const trackPrefixCls = `${prefixCls}-track`
      const className
        = replaceCls
          || cls(
            trackPrefixCls,
            {
              [`${trackPrefixCls}-${index + 1}`]: index !== null && range,
              [`${prefixCls}-track-draggable`]: onStartMove,
            },
            classNames.track,
          )

      const positionStyle: CSSProperties = {}
      switch (direction) {
        case 'rtl':
          positionStyle.right = `${offsetStart * 100}%`
          positionStyle.width = `${offsetEnd * 100 - offsetStart * 100}%`
          break

        case 'btt':
          positionStyle.bottom = `${offsetStart * 100}%`
          positionStyle.height = `${offsetEnd * 100 - offsetStart * 100}%`
          break

        case 'ttb':
          positionStyle.top = `${offsetStart * 100}%`
          positionStyle.height = `${offsetEnd * 100 - offsetStart * 100}%`
          break

        default:
          positionStyle.left = `${offsetStart * 100}%`
          positionStyle.width = `${offsetEnd * 100 - offsetStart * 100}%`
      }
      return (
        <div
          class={className}
          style={{ ...positionStyle, ...attrs.style as CSSProperties }}
          onMousedown={onStartMove || dragDisabled ? onInternalStartMove : undefined}
        />
      )
    }
  },
})

export default Track
