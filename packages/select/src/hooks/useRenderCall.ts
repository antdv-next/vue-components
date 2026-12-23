import { setBlockTracking } from 'vue'

/**
 * Runs code that calls functions of the user which return nodes, outside of a
 * `<component :is="renderNode(fn)">`. Vapor uses `useRenderCall.vapor.ts` in its place.
 */
export default function useRenderCall(): <T>(run: () => T) => T {
  return (run) => {
    // A template has its block open, which collects every component vnode that is created.
    // One that is cloned and never rendered itself would break the next patch.
    setBlockTracking(-1)
    try {
      return run()
    }
    finally {
      setBlockTracking(1)
    }
  }
}
