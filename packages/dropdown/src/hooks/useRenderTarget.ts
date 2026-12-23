import type { Ref, VNode } from 'vue'
import type { DropdownSlots } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { createVNode } from 'vue'

/**
 * Renders the child with a class and a ref in the Virtual DOM. In Vapor the template
 * does it with `SlotTarget`, and this is `useRenderTarget.vapor.ts`.
 */
export default function useRenderTarget(slots: DropdownSlots, getClass: () => string, childRef: Ref<any>): (() => VNode | null) | undefined {
  return () => {
    const child = filterEmpty(slots.default?.() ?? [])[0]
    return child ? createVNode(child, { class: getClass(), ref: childRef }) : null
  }
}
