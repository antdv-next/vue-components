import type { CSSProperties } from 'vue'
import type { ProgressProps } from './interface.ts'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import { getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import { defineComponent, toRaw } from 'vue'
import { defaultProps, useTransitionDuration } from './common.ts'
import useId from './hooks/useId.ts'
import getIndeterminateLine from './utils/getIndeterminateLine'

const Line = defineComponent<ProgressProps>(
  (props = defaultProps, { attrs }) => {
    const paths = useTransitionDuration()
    const mergedId = useId(props?.id)

    return () => {
      const {
        id,
        className,
        classNames = {},
        styles = {},
        percent,
        prefixCls,
        strokeColor,
        strokeLinecap,
        strokeWidth,
        railColor,
        railWidth,
        transition,
        loading,
        ...restProps
      } = toRaw(props)

      // Circle-only options can be present when sharing ProgressProps.
      delete restProps.gapPosition
      delete restProps.gapDegree
      delete restProps.steps
      const { restAttrs, style } = getAttrStyleAndClass(attrs)
      const percentList = Array.isArray(percent) ? percent : [percent]
      const strokeColorList = Array.isArray(strokeColor) ? strokeColor : [strokeColor]

      const center = strokeWidth! / 2
      const right = 100 - strokeWidth! / 2
      const pathString = `M ${strokeLinecap === 'round' ? center : 0},${center}
         L ${strokeLinecap === 'round' ? right : 100},${center}`
      const viewBoxString = `0 0 100 ${strokeWidth}`

      const { indeterminateStyleProps, indeterminateStyleAnimation } = getIndeterminateLine({
        id: mergedId,
        loading: loading!,
        percent: percentList[0]!,
        strokeLinecap: strokeLinecap!,
        strokeWidth: strokeWidth!,
      })
      let stackPtg = 0
      return (
        <svg
          role="presentation"
          {...restProps}
          {...restAttrs}
          class={[`${prefixCls}-line`, classNames.root, className]}
          preserveAspectRatio="none"
          viewBox={viewBoxString}
          style={{
            ...styles.root,
            ...style,
          }}
          id={id}
        >
          <path
            class={[`${prefixCls}-line-rail`, classNames.rail]}
            d={pathString}
            stroke-linecap={strokeLinecap}
            stroke={railColor}
            stroke-width={railWidth ?? strokeWidth}
            fill-opacity="0"
            style={styles.rail}
          />
          {
            percentList.map((ptg, index) => {
              let dashPercent = 1
              switch (strokeLinecap) {
                case 'round':
                  dashPercent = 1 - strokeWidth! / 100
                  break
                case 'square':
                  dashPercent = 1 - strokeWidth! / 2 / 100
                  break
                default:
                  dashPercent = 1
                  break
              }
              const pathStyle: CSSProperties = {
                strokeDasharray: `${ptg! * dashPercent}px, 100px`,
                strokeDashoffset: `-${stackPtg}px`,
                transition: transition
                  || 'stroke-dashoffset 0.3s ease 0s, stroke-dasharray .3s ease 0s, stroke 0.3s linear',
                ...indeterminateStyleProps,
              }
              const color = strokeColorList[index] || strokeColorList[strokeColorList.length - 1]
              stackPtg += ptg!
              return (
                <path
                  key={index}
                  class={[`${prefixCls}-line-path`, classNames.track]}
                  d={pathString}
                  stroke-linecap={strokeLinecap}
                  stroke={color as string}
                  stroke-width={strokeWidth}
                  fill-opacity="0"
                  ref={(elem) => {
                    // https://reactjs.org/docs/refs-and-the-dom.html#callback-refs
                    // React will call the ref callback with the DOM element when the component mounts,
                    // and call it with `null` when it unmounts.
                    // Refs are guaranteed to be up-to-date before componentDidMount or componentDidUpdate fires.
                    paths.value[index] = getDOM(elem) as SVGPathElement
                  }}
                  style={{ ...pathStyle, ...styles.track }}
                />
              )
            })
          }
          {indeterminateStyleAnimation}
        </svg>
      )
    }
  },
  {
    name: 'Line',
    inheritAttrs: false,
  },
)

export default Line
