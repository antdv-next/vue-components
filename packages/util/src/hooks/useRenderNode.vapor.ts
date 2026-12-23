// @ts-expect-error `setCurrentInstance` is only in Vue 3.6, and the rest not in its types
import { currentInstance, effectScope, Fragment, h, isVNode, onScopeDispose, restoreCurrentInstance, setCurrentInstance } from 'vue'
import { isEmptyNode } from '../is'

function toNode(item: unknown) {
  return item && typeof item === 'object' ? item : document.createTextNode(isEmptyNode(item) ? '' : String(item))
}

/** A DOM node or an instance, neither of which can be the child of a vnode. */
function isBlock(item: unknown) {
  return !!item && typeof item === 'object' && !isVNode(item)
}

/**
 * A component that renders `block`, and disposes of what made it once it is gone.
 * `isContent` tells `SlotRoot` that the user's content is what is in it.
 */
function own(block: any, dispose?: () => void) {
  const render = () => {
    if (dispose)
      onScopeDispose(dispose)
    // Vue warns about a component that returns nothing
    return block ?? []
  }
  render.__vapor = true
  render.isContent = true
  // Without it, Vue passes only class, style and listeners on
  render.props = [] as string[]
  render.block = block
  render.dispose = dispose
  return render
}

/** Vnodes are there only where the interop plugin is installed, i.e. when it is given some. */
function toBlock(value: any, dispose?: () => void) {
  if (isEmptyNode(value))
    return null
  if (!Array.isArray(value))
    return toNode(value)
  const nodes = value.flat(Number.POSITIVE_INFINITY)
  if (!nodes.some(isVNode))
    return nodes.map(toNode)
  // Vue patches the vnodes in place, so nothing but the blocks between them has to be owned
  if (!nodes.some(isBlock))
    dispose?.()
  return h(Fragment, null, nodes.map(item => isBlock(item) ? h(own(item, dispose)) : item))
}

/** `useRenderNode` for Vapor, where content is DOM nodes, components, or functions returning them. */
export default function useRenderNode() {
  const owner = currentInstance
  return (node: any, ...args: any[]): any => {
    if (typeof node !== 'function')
      return toBlock(node)

    // Owns the components that the function creates, or they would never unmount
    const scope = effectScope()
    const dispose = () => scope.stop()
    // Vue asks a computed whether it is dirty before it sets the instance of the effect.
    // What is created then would have neither a parent nor an app.
    const prev = owner && !currentInstance ? setCurrentInstance(owner) : undefined
    let value: any
    try {
      value = scope.run(() => node(...args))
    }
    finally {
      if (prev)
        restoreCurrentInstance(prev)
    }
    const block = toBlock(value, dispose)
    // Not wrapped: an inline function is a new one each time, and its content would be
    // mounted again instead of patched.
    if (!isVNode(block))
      return own(block, dispose)
    if (isVNode(value))
      dispose()
    return block
  }
}
