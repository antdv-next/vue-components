/**
 * A slot with an object to destructure, as a render function with a node and `info`.
 *
 * It returns a new function on each call: in the Virtual DOM the slot may render something
 * else by then, which neither the slot nor an equal function would tell.
 */
export function toRenderFunction(getSlot: () => ((props: any) => any) | undefined, nodeKey: string): any {
  if (!getSlot())
    return undefined
  // Copies the getters of `info`, as reading them all would track them all
  return (node: any, info: object) => getSlot()?.(Object.defineProperties({}, {
    [nodeKey]: { value: node, enumerable: true },
    ...Object.getOwnPropertyDescriptors(info),
  }))
}
