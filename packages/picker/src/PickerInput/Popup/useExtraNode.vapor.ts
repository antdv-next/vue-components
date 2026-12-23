import type { ExtraNode } from './useExtraNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import { shallowRef } from 'vue'

/** `useExtraNode` for Vapor, where the wrapper and the node in it update on their own. */
export default function useExtraNode(renderExtra: () => any): ExtraNode {
  const renderNode = useRenderNode()
  const shown = shallowRef(false)
  const block = shallowRef<any>()

  return {
    render: () => {
      let isShown = false
      block.value = renderNode(() => {
        const node = renderExtra()
        isShown = isVueRenderable(node)
        return node
      })
      shown.value = isShown
      return isShown
    },
    isShown: () => shown.value,
    getNode: () => block.value,
  }
}
