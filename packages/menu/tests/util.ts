import * as vue from 'vue'
import { defineComponent, getCurrentInstance, h } from 'vue'
import Menu, * as components from '../src'

/**
 * The tests write child elements in JSX. Only the Virtual DOM can read their `key`, so for
 * Vapor it is passed as `eventKey`, as a user has to do it.
 */
function withEventKey<T>(component: T): T {
  if (!(component as any).__vapor)
    return component
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      const { key } = getCurrentInstance()!.vnode
      return () => h(component as any, { ...key != null && { eventKey: key }, ...attrs }, slots)
    },
  }) as T
}

export const MenuItem = withEventKey(components.MenuItem)
export const SubMenu = withEventKey(components.SubMenu)
export const Divider = components.Divider
export const MenuItemGroup = components.MenuItemGroup
export const isVapor = !!(components.MenuItem as any).__vapor
/** An element around the node that a render function gets. In Vapor that is an instance, which no vnode can contain. */
export function wrapNode(tag: string, attrs: Record<string, any>, node: any) {
  if (!isVapor)
    return h(tag, attrs, [node])
  const element = document.createElement(tag)
  Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value))
  ;(vue as any).insert(node, element)
  return element
}

export default Menu
