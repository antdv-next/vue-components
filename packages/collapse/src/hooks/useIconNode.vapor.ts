import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import { shallowRef } from 'vue'

/**
 * `useIconNode` for Vapor, where the wrapper and the icon in it update on their own. The
 * wrapper stays when it is only the icon that changes.
 */
export default function useIconNode(renderIcon: () => any): { hasIcon: () => boolean, getIcon: () => any } {
  const renderNode = useRenderNode()
  const icon = shallowRef<any>()

  return {
    hasIcon: () => {
      let shown = false
      icon.value = renderNode(() => {
        const node = renderIcon()
        shown = isVueRenderable(node)
        return node
      })
      return shown
    },
    getIcon: () => icon.value,
  }
}
