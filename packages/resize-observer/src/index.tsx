import { warning } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { createVNode, defineComponent, isVNode } from 'vue'
import { Collection } from './Collection.tsx'
import SingleObserver, { useSingleObserver } from './SingleObserver'
import { _rs } from './utils/observerUtil'

export { default as useResizeObserver } from './useResizeObserver'
const INTERNAL_PREFIX_KEY = 'vc-observer-key'
export {
  /** @private Test only for mock trigger resize event */
  _rs,
}

export interface SizeInfo {
  width: number
  height: number
  offsetWidth: number
  offsetHeight: number
}

export type OnResize = (size: SizeInfo, element: HTMLElement) => void

export interface ResizeObserverProps {
  /** Pass to ResizeObserver.Collection with additional data */
  data?: any
  disabled?: boolean
  /** Trigger if element resized. Will always trigger when first time render. */
  onResize?: OnResize
}

const ResizeObserver = defineComponent<ResizeObserverProps>({
  // As before, when `SingleObserver` was always the root: nothing falls through to the child
  inheritAttrs: false,
  setup(props, { slots }) {
    // One child is by far the most common case. It is observed here, without a component for it.
    const { setRef } = useSingleObserver(props)
    return () => {
      const childNodes = filterEmpty(slots.default?.() ?? []).filter(Boolean)
      if (process.env.NODE_ENV !== 'production') {
        if (childNodes.length > 1) {
          warning(
            false,
            'Find more than one child node with `children` in ResizeObserver. Please use ResizeObserver.Collection instead.',
          )
        }
        else if (childNodes.length === 0) {
          warning(false, '`children` of ResizeObserver is empty. Nothing is in observe.')
        }
      }
      if (childNodes.length === 1 && isVNode(childNodes[0])) {
        return createVNode(childNodes[0], { ref: setRef })
      }
      const children = childNodes.map((child, index) => {
        const key = child?.key || `${INTERNAL_PREFIX_KEY}-${index}`
        return (
          <SingleObserver {...props} key={key}>
            {child}
          </SingleObserver>
        )
      })
      return children.length === 1 ? children[0] : children
    }
  },
})

ResizeObserver.Collection = Collection

export default ResizeObserver as typeof ResizeObserver & {
  Collection: typeof Collection
}
