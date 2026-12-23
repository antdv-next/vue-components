import type { VNode } from 'vue'
import type { TriggerProps, TriggerSlots } from '../interface'
import type { PopupState } from '../popupState'
import { useSlotTarget } from '@v-c/util/dist/SlotTarget'
import { Fragment, h } from 'vue'
import TriggerPopup from '../TriggerPopup.vue'

export interface RenderRootOptions {
  props: Readonly<TriggerProps>
  slots: TriggerSlots
  popupState: PopupState
  /** Called with the target, see `SlotTarget`. */
  onRoot: (root: any, key?: PropertyKey, exposed?: any) => void
  /** What the target gets. */
  getChildProps: () => Record<string, any>
  shouldRenderPopup: () => boolean
}

/**
 * Renders the target and the popup in the Virtual DOM, without a component around the
 * target. In Vapor the template does it, and this is `useRenderRoot.vapor.ts`.
 *
 * The template of the Virtual DOM cannot have the target in a `<component :is>` next to
 * the popup: Vue then keeps the element of the first render for it, and moves that one
 * when the trigger itself is moved in a list.
 */
export default function useRenderRoot({ props, slots, popupState, onRoot, getChildProps, shouldRenderPopup }: RenderRootOptions): (() => VNode) | undefined {
  const renderTarget = useSlotTarget(onRoot)!
  let renderCount = 0

  return () => {
    const slotProps = { open: popupState.mergedOpen.value }
    const target = slots.target
      ? slots.target({ ...slotProps, bind: getChildProps(), setRef: onRoot })
      : renderTarget(() => slots.default?.(slotProps), getChildProps())
    return h(Fragment, null, [
      target,
      shouldRenderPopup()
        ? h(TriggerPopup, {
            state: popupState,
            popup: slots.popup ?? props.popup,
            isSlot: !!slots.popup,
            // `popup` may read anything, so it is rendered each time the trigger is
            renderCount: renderCount++,
          })
        : null,
    ])
  }
}
