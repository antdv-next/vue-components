import type { Slots, VNode } from 'vue'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { createVNode, Fragment } from 'vue'

export interface InputNodeRenderer {
  /**
   * The `input` slot, or the `default` one with `value` and `inputProps` added to
   * its child. Without a component in between, so the child stays the root.
   */
  render: (slots: Slots, value: unknown, inputProps: Record<string, any>) => VNode
  /** Key of the child rendered last. Bind it, or a `v-if` replaces it with its own. */
  getKey: () => PropertyKey | undefined
}

/** Vapor has no vnodes: `useInputNode.vapor.ts` returns nothing, and templates use `<slot>`. */
export default function useInputNode(): InputNodeRenderer | undefined {
  let key: PropertyKey | undefined
  return {
    render(slots, value, inputProps) {
      const nodes = filterEmpty(slots.input ? slots.input({ inputProps }) : slots.default?.())
      const child = nodes.length === 1 ? nodes[0] : createVNode(Fragment, null, nodes)
      key = child.key ?? undefined
      return slots.input ? child : createVNode(child, { value, ...inputProps })
    },
    getKey: () => key,
  }
}
