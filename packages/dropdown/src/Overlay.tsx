import type { DropdownProps } from './Dropdown.tsx'
import { resolveToElement } from '@v-c/util/dist/vnode'
import { createVNode, defineComponent, shallowRef, toRaw, unref } from 'vue'

export type OverlayProps = Pick<
  DropdownProps,
    'overlay' | 'arrow' | 'prefixCls'
>

const Overlay = defineComponent<OverlayProps>(
  (props, { expose }) => {
    const overlayRef = shallowRef()
    const setRef = (el: any) => {
      overlayRef.value = el
    }

    // Stand in for the overlay node's ref (rc-dropdown forwards its ref to the
    // overlay): prefer the node's own `focus` (e.g. Menu), otherwise use its DOM.
    expose({
      /** Whether the overlay node handles `focus` by itself */
      isFocusForwarded: () => typeof overlayRef.value?.focus === 'function',
      focus: (options?: FocusOptions) => {
        const node = overlayRef.value
        if (typeof node?.focus === 'function') {
          node.focus(options)
        }
        else {
          resolveToElement(node)?.focus(options)
        }
      },
      querySelector: (selector: string) =>
        resolveToElement(overlayRef.value)?.querySelector(selector) ?? null,
      // The overlay node's own element (a Menu's root list when it is a Menu).
      getElement: (): Element | null => {
        const node = overlayRef.value
        return unref(node?.list) ?? resolveToElement(node) ?? null
      },
    })
    return () => {
      const { overlay, arrow, prefixCls } = toRaw(props)
      const overlayNode = typeof overlay === 'function' ? (overlay as any)?.() : overlay
      return (
        <>
          {arrow && <div class={`${prefixCls}-arrow`} />}
          {
            createVNode(
              overlayNode,
              {
                ref: setRef,
              },
            )
          }
        </>
      )
    }
  },
)

export default Overlay
