import type { VueNode } from '@v-c/util/dist/type'
import { setBlockTracking } from 'vue'

/**
 * Calls a function of the user that returns a label, which is text or has nodes. Vapor uses
 * `useRenderLabel.vapor.ts` in its place.
 */
export default function useRenderLabel(): (render: () => VueNode) => VueNode {
  return (render) => {
    // A template has its block open, which collects every component vnode that is created.
    // One that is cloned and never rendered itself would break the next patch.
    setBlockTracking(-1)
    try {
      return render()
    }
    finally {
      setBlockTracking(1)
    }
  }
}
