import type { ComponentInternalInstance } from 'vue'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { getCurrentInstance } from 'vue'

let uuid = 0

export const isBrowserClient = process.env.NODE_ENV !== 'test' && canUseDom()

/**
 * The same id as Vue's `useId`, or `undefined` before Vue 3.5. `useId` itself is not imported:
 * older versions do not export it, which fails to load in browsers and in webpack.
 */
function useVueId(instance: ComponentInternalInstance | null): string | undefined {
  // [prefix, next index, async boundaries]
  const ids = (instance as { ids?: [string, number, number] } | null)?.ids
  return ids && `${(instance!.appContext.config as { idPrefix?: string }).idPrefix || 'v'}-${ids[0]}${ids[1]++}`
}

function getUUID(instance: ComponentInternalInstance | null, vueId?: string): number | string {
  if (process.env.NODE_ENV === 'test') {
    return 'TEST_OR_SSR'
  }
  // While hydrating, `el` is already the server-rendered node and the id has to match it.
  // Otherwise use the counter: Vue's ids are only unique within one app.
  if (!isBrowserClient || instance?.vnode.el) {
    return vueId ?? 'TEST_OR_SSR'
  }
  const retId = uuid
  uuid += 1
  return retId
}

export default (id?: string) => {
  const instance = getCurrentInstance()
  // Always called, so that the server and the client count the same
  const vueId = useVueId(instance)
  return id || `vc_progress_${getUUID(instance, vueId)}`
}
