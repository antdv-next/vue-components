import { afterEach } from 'vitest'
import { createComponent, createVaporApp, defineVaporComponent, shallowReactive } from 'vue-vapor'

const cleanups: (() => void)[] = []

afterEach(() => cleanups.splice(0).forEach(cleanup => cleanup()))

/**
 * Mounts in a plain Vapor app for `tests/vapor`: without `vaporInteropPlugin`,
 * unlike the shared tests. Assign to `state` to change, add or `delete` props. Unmounts itself.
 * A slot is a Vapor one: a function that returns DOM nodes or Vapor components.
 */
export function mountVapor(component: any, props: Record<string, any> = {}, slots?: Record<string, (props: any) => any>) {
  const host = document.body.appendChild(document.createElement('div'))
  const state = shallowReactive({ ...props })
  const app = createVaporApp(defineVaporComponent({
    setup(_, { expose }) {
      const instance = createComponent(component, { $: [() => state] } as any, slots as any, true) as any
      expose(instance.exposed ?? {})
      return instance
    },
  }))
  const instance = app.mount(host) as any
  cleanups.push(() => {
    app.unmount()
    host.remove()
  })
  return { state, instance, host }
}
