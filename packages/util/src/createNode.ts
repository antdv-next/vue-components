import { h } from 'vue'

/**
 * Creates the default node that a render function gets, as in
 * `itemRender(item, { originNode })`. The function may return it as is, in an
 * array, or not at all. In Vapor it cannot be the child of a vnode.
 *
 * Call it while the function runs, with a getter for the argument. In Vapor the node
 * belongs to that run, and one from outside of it is dead once the function runs again:
 *
 *     renderNode(itemRender, item, { get originNode() { return createNode(Item) } })
 *
 * `getProps` is a function so that Vapor can follow what it reads. Vapor uses
 * `createNode.vapor.ts`, where the result is a component instance.
 */
export default function createNode(component: any, getProps: () => Record<string, any> = () => ({}), slots?: Record<string, (props: any) => any>): any {
  return h(component, getProps(), slots)
}
