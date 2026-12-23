import type { Ref } from 'vue'
import type { SliderProps, SliderSlots } from '../interface'
import { toArray } from '@v-c/util/dist/Children/toArray'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneVNode, Fragment, getCurrentInstance, h, isVNode, setBlockTracking } from 'vue'
import { getInnerProps, groupSlides } from '../utils/groupSlides'

const getNodes = (content: any): any[] => filterEmpty(toArray(content ?? []))

/**
 * The slides, from the children or from `items`. The Virtual DOM groups the vnodes that the
 * slot returns, so call these while rendering. Vapor uses `useSlides.vapor.ts`.
 */
export default function useSlides(
  props: SliderProps,
  slots: SliderSlots,
  settings: Ref<Record<string, any> | 'unslick'>,
) {
  const instance = getCurrentInstance()
  // Without a value yet, there is no item that the slot could be given
  const hasItems = () => !!props.items || 'items' in (instance?.vnode.props ?? {})

  const getChildren = (): any[] => {
    if (!hasItems())
      return getNodes(slots.default?.({} as any))
    return (props.items ?? []).map((item, index) => {
      const nodes = getNodes(slots.default?.({ item, index, cloned: false }))
      return nodes.length === 1 ? nodes[0] : h(Fragment, nodes)
    })
  }

  const createSlides = (settings: Record<string, any>) => {
    const { variableWidth } = settings
    const slidesPerRow = settings.slidesPerRow || 1
    let width: any = null
    return groupSlides(getChildren(), settings, (rows, start) => {
      const children = rows.map((row, i) => h('div', { key: start * 10 + start + i * slidesPerRow }, row.map(({ child, index }) => {
        const node = isVNode(child) ? child : h('div', [child])
        // The one of the slide before, if it has none
        if (variableWidth && node.props?.style)
          width = (node.props.style as any).width
        return cloneVNode(node, {
          key: index,
          tabindex: -1,
          style: {
            width: `${100 / slidesPerRow}%`,
            display: 'inline-block',
          },
        })
      })))
      // One child, or `useTrackSlides` could not keep the content as it is
      return h('div', variableWidth ? { key: start, style: { width } } : { key: start }, [children])
    })
  }

  return {
    /** The children as they are, for a breakpoint with `unslick`. */
    renderChildren: (): any => h(Fragment, getChildren()),
    getSliderProps: () => {
      // The template collects the vnodes that are created meanwhile, but renders other ones
      setBlockTracking(-1)
      try {
        const current = settings.value as Record<string, any>
        return getInnerProps(current, createSlides(current))
      }
      finally {
        setBlockTracking(1)
      }
    },
  }
}
