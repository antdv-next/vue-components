import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import { setBlockTracking } from 'vue'

export interface ExtraNode {
  /** Calls the function, so do it once per render and before the others */
  render: () => boolean
  isShown: () => boolean
  getNode: () => any
}

/**
 * What `renderExtraFooter` returns, which gets a wrapper only if there is anything.
 * Vapor uses `useExtraNode.vapor.ts` in its place.
 */
export default function useExtraNode(renderExtra: () => any): ExtraNode {
  const renderNode = useRenderNode()
  let node: any
  const isShown = () => isVueRenderable(node)

  return {
    render: () => {
      // A template calls this with its block open, which collects every component vnode that is
      // created. One that is cloned and never rendered itself would break the next patch.
      setBlockTracking(-1)
      try {
        node = renderExtra()
      }
      finally {
        setBlockTracking(1)
      }
      return isShown()
    },
    isShown,
    getNode: () => renderNode(node),
  }
}
