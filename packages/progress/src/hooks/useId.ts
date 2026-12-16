import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { getCurrentInstance, useId } from 'vue'

let uuid = 0

export const isBrowserClient = process.env.NODE_ENV !== 'test' && canUseDom()

function getUUID(vueId: string): number | string {
  if (process.env.NODE_ENV === 'test') {
    return 'TEST_OR_SSR'
  }
  // While hydrating, `el` is already the server-rendered node and the id has to match it.
  // Otherwise use the counter: Vue's ids are only unique within one app.
  if (!isBrowserClient || getCurrentInstance()?.vnode.el) {
    return vueId
  }
  const retId = uuid
  uuid += 1
  return retId
}

export default (id?: string) => {
  // Always called, so that the server and the client count the same
  const vueId = useId()
  return id || `vc_progress_${getUUID(vueId)}`
}
