// Stands in for `@vue/test-utils` in the Vapor test projects, see vitest.vapor.ts.
// @ts-expect-error resolved by an alias
import { mount as baseMount, config } from '#test-utils'
import { cloneVNode, defineComponent, h, isVNode, shallowRef, vaporInteropPlugin } from 'vue-vapor'

// @ts-expect-error resolved by an alias
export * from '#test-utils'

config.global.plugins.push(vaporInteropPlugin)

/** `mount` cannot use a Vapor component as the root, so render it from a host. */
export function mount(component: any, options?: any) {
  // `mount(<X />)`
  if (isVNode(component) && (component.type as any).__vapor)
    return baseMount(() => cloneVNode(component), options)
  if (!component?.__vapor)
    return baseMount(component, options)

  return baseMount(defineComponent({
    name: 'VaporHost',
    inheritAttrs: false,
    setup(_, { attrs, slots, expose }) {
      const exposed = shallowRef<any>()
      expose(new Proxy({}, {
        get: (_target, key) => exposed.value?.[key],
        has: (_target, key) => !!exposed.value && key in exposed.value,
      }))
      return () => h(component, { ...attrs, ref: exposed }, slots)
    },
  }), options)
}
