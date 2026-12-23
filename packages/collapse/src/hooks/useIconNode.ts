import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import { setBlockTracking } from 'vue'

/**
 * The node of `expandIcon`, which only gets a wrapper if there is one. The function is
 * called once per render, by `hasIcon`. Vapor uses `useIconNode.vapor.ts` in its place.
 */
export default function useIconNode(renderIcon: () => any): { hasIcon: () => boolean, getIcon: () => any } {
  const renderNode = useRenderNode()
  let icon: any

  return {
    hasIcon: () => {
      // A template calls this with its block open, which collects every component vnode that is
      // created. One that is cloned and never rendered itself would break the next patch.
      setBlockTracking(-1)
      try {
        icon = renderIcon()
      }
      finally {
        setBlockTracking(1)
      }
      return isVueRenderable(icon)
    },
    getIcon: () => renderNode(icon),
  }
}
