import type { VueNode } from '@v-c/util/dist/type'
import type { AriaAttributes, ComputedRef } from 'vue'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed } from 'vue'

export type ClosableConfig = {
  closeIcon?: VueNode
  disabled?: boolean
  onClose?: VoidFunction
} & AriaAttributes & Record<`data-${string}`, unknown>

export type ClosableType = boolean | ClosableConfig | null | undefined

export interface ParsedClosableConfig extends ClosableConfig {
  closeIcon: VueNode
  disabled: boolean
}

/**
 * Normalizes the closable option into a parsed config and the aria
 * props for the close button. Mirrors rc-notification@2.0 useClosable.
 */
export default function useClosable(
  getClosable: () => ClosableType,
): [ComputedRef<ParsedClosableConfig>, ComputedRef<Record<string, unknown>>] {
  const closableConfig = computed<ParsedClosableConfig>(() => {
    const closable = getClosable()
    if (closable === false) {
      return { closeIcon: null, disabled: true }
    }
    const obj: ClosableConfig = typeof closable === 'object' && closable !== null ? closable : {}
    return {
      ...obj,
      closeIcon: 'closeIcon' in obj ? obj.closeIcon : '×',
      disabled: obj.disabled ?? false,
    }
  })

  // Forward aria-* and data-* props from the closable config to the close button.
  const closableAriaProps = computed(() => pickAttrs(closableConfig.value, { aria: true, data: true }))

  return [
    closableConfig,
    closableAriaProps,
  ]
}
