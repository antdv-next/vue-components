import type { VueNode } from '@v-c/util/dist/type'
import type { Ref } from 'vue'
import type { BaseSelectProps } from '../BaseSelect/interface'
import { computed } from 'vue'
import useRenderCall from './useRenderCall'

export interface ComponentsConfig {
  root?: VueNode | string | any
  input?: VueNode | string | any
}

export default function useComponents(
  components: Ref<ComponentsConfig | undefined>,
  getInputElement?: Ref<BaseSelectProps['getInputElement']>,
  getRawInputElement?: Ref<BaseSelectProps['getRawInputElement']>,
): Ref<ComponentsConfig> {
  const call = useRenderCall()

  return computed<ComponentsConfig>(() => {
    let { root, input } = components.value || {}

    call(() => {
      // root: getRawInputElement
      if (getRawInputElement?.value) {
        root = getRawInputElement.value()
      }

      // input: getInputElement
      if (getInputElement?.value) {
        input = getInputElement.value()
      }
    })

    return {
      root,
      input,
    }
  })
}
