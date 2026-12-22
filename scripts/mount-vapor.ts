import { afterEach } from 'vitest'
import { createVaporApp, shallowReactive } from 'vue-vapor'

const cleanups: (() => void)[] = []

afterEach(() => cleanups.splice(0).forEach(cleanup => cleanup()))

/**
 * Mounts in a plain Vapor app for `tests/vapor`: without `vaporInteropPlugin`,
 * unlike the shared tests. Assign to `state` to change the props. Unmounts itself.
 */
export function mountVapor(component: any, props: Record<string, any> = {}) {
  const host = document.body.appendChild(document.createElement('div'))
  const state = shallowReactive({ ...props })
  const getters = Object.fromEntries(Object.keys(state).map(key => [key, () => state[key]]))
  const app = createVaporApp(component, getters)
  const instance = app.mount(host) as any
  cleanups.push(() => {
    app.unmount()
    host.remove()
  })
  return { state, instance, host }
}
