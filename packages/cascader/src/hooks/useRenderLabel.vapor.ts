// @ts-expect-error Some of these are only in Vue 3.6
import { currentInstance, effectScope, isVNode, restoreCurrentInstance, setCurrentInstance } from 'vue'

function hasBlock(label: any): boolean {
  return Array.isArray(label) ? label.some(hasBlock) : !!label && typeof label === 'object' && !isVNode(label)
}

/**
 * `useRenderLabel` for Vapor. A label is computed long before it is shown, and maybe more than
 * once, but a DOM node or a component belongs to what creates it. So this only finds out
 * whether there is one, and passes the function on for where it is shown.
 */
export default function useRenderLabel(): (render: () => any) => any {
  const owner = currentInstance
  return (render) => {
    const scope = effectScope(true)
    // A computed may run before Vue has set the instance
    const prev = owner && !currentInstance ? setCurrentInstance(owner) : undefined
    try {
      const label = scope.run(render)
      return hasBlock(label) ? render : label
    }
    finally {
      if (prev)
        restoreCurrentInstance(prev)
      scope.stop()
    }
  }
}
