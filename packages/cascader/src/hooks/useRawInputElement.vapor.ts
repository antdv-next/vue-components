import type { Slot } from 'vue'
import createNode from '@v-c/util/dist/createNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
// @ts-expect-error Some of these are only in Vue 3.6
import { createSlot, renderEffect, shallowRef, watchSyncEffect } from 'vue'

/**
 * BaseSelect gives its attributes and listeners to a component, but only this one can render
 * its own slot. So the component gets them for a `SlotTarget` that is created here.
 */
function createRawInput() {
  const bind = shallowRef<Record<string, any>>({})
  const child = shallowRef<{ root: any, exposed?: any }>()
  const target = createNode(SlotTarget, () => ({
    bind: bind.value,
    onRoot: (root: any, _key: PropertyKey, exposed?: any) => child.value = { root, exposed },
  }), { default: () => createSlot('default') })

  const call = (name: 'focus' | 'blur', ...args: any[]) => {
    const { root, exposed } = child.value ?? {}
    return (exposed ?? root)?.[name]?.(...args)
  }

  return {
    __vapor: true,
    name: 'RawInput',
    inheritAttrs: false,
    setup(_: any, { attrs, expose }: any) {
      watchSyncEffect(() => bind.value = { ...attrs })
      expose({
        focus: (options?: FocusOptions) => call('focus', options),
        blur: () => call('blur'),
        get nativeElement() { return child.value?.root },
      })
      return target
    },
  }
}

/** `useRawInputElement` for Vapor, where a slot cannot be called for its child. */
export default function useRawInputElement(slots: { default?: Slot }): () => (() => any) | undefined {
  const getElement = shallowRef<() => any>()
  let hasSlot = false
  // Not a computed: the slot needs this instance and what Vue has set up for its render
  renderEffect(() => {
    if (hasSlot === !!slots.default)
      return
    hasSlot = !hasSlot
    const rawInput = hasSlot ? createRawInput() : undefined
    getElement.value = rawInput && (() => rawInput)
  })
  return () => getElement.value
}
