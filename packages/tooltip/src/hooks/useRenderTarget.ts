import type { VNode } from 'vue'
import type { TooltipSlots } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { createVNode } from 'vue'

/**
 * Renders the child with its description in the Virtual DOM, where it can be read
 * from the vnode. Vapor uses `useDescribedTarget` in its place.
 */
export default function useRenderTarget(slots: TooltipSlots, getDescription: (open: boolean) => string | undefined): ((open: boolean) => VNode | null) | undefined {
  return (open) => {
    const child = filterEmpty(slots.default?.({ open }))[0]
    if (!child) {
      return null
    }
    const ariaDescribedBy = [child.props?.['aria-describedby'], getDescription(open)]
      .filter(Boolean)
      .join(' ')
    return createVNode(child, { 'aria-describedby': ariaDescribedBy || undefined })
  }
}
