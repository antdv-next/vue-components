import type { OnResize } from '@v-c/resize-observer'
import { CollectionContext } from '@v-c/resize-observer/dist/context'
import { createResizeListener } from '@v-c/resize-observer/dist/useResizeObserver'
import { observe, unobserve } from '@v-c/resize-observer/dist/utils/observerUtil'
import { inject } from 'vue'

type SizeRef = (node: any) => void

/**
 * Measures an element like `ResizeObserver` does, without its two components.
 *
 * Use it as `:ref="sizeRef(enabled)"`. These are two functions because Vapor calls a function
 * ref again only if it is another one, and the Virtual DOM does not tell the former one.
 */
export default function useSizeRef(onResize: OnResize, onRef: SizeRef): (enabled: boolean) => SizeRef {
  const onCollectionResize = inject(CollectionContext, undefined)
  // Keeps the last size, which outlives the element
  const listener = createResizeListener(onResize, (size, element) => onCollectionResize?.(size, element, undefined))
  let observed: Element | null = null

  const [ignoreSize, observeSize] = [false, true].map<SizeRef>(enabled => (node) => {
    onRef(node)
    // A tag may turn out to be the name of a global component
    const element: Element | null = enabled ? node?.$el ?? node : null
    if (element === observed)
      return
    if (observed)
      unobserve(observed, listener)
    observed = element
    if (element)
      observe(element, listener)
  })

  return enabled => enabled ? observeSize : ignoreSize
}
