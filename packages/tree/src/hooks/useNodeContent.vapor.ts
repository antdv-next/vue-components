import type { TreeContextProps } from '../contextTypes'
import type { TreeNodeProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import warning from '@v-c/util/dist/warning'
import { isVNode, shallowRef } from 'vue'

/** A node is in one place at a time, and to remove it from another one would throw. */
function cloneSharedNode(content: any): any {
  if (Array.isArray(content))
    return content.map(cloneSharedNode)
  // Vue clones a vnode that is mounted already
  if (isVNode(content))
    return content

  const isNode = content instanceof Node
  // What `createNode` returns
  const isInstance = !isNode && !!content && typeof content === 'object' && 'block' in content
  warning(!isNode && !isInstance, 'Every node of Tree shows `icon`, `switcherIcon`, `checkable` and `draggable.icon`, but a DOM node or a component instance can be in one place only. Pass a function instead.')
  return isNode ? content.cloneNode(true) : isInstance ? null : content
}

/**
 * `useNodeContent` for Vapor, where a function runs again when something it has read changes.
 * It gets the props themselves, or an object that reads them on demand.
 */
export default function useNodeContent(props: TreeNodeProps<any>, context: TreeContextProps<any>) {
  const renderNode = useRenderNode()
  const switcherIconDom = shallowRef<any>()

  return {
    renderContent: renderNode,
    renderShared: (content: any, ...args: any[]) =>
      renderNode(typeof content === 'function' ? content : cloneSharedNode(content), ...args),
    renderTitle: (title: any) => {
      if (typeof title === 'function')
        return renderNode(title, props.data)
      const { titleRender } = context
      if (!titleRender)
        return renderNode(title)
      return renderNode(() => {
        const titleNode = titleRender(props.data)
        const nodes = [titleNode].flat(Number.POSITIVE_INFINITY).filter(Boolean)
        return nodes.length ? titleNode : title
      })
    },
    hasSwitcher: (isLeaf: boolean) => {
      const switcherIcon: any = props.switcherIcon || context.switcherIcon
      if (typeof switcherIcon !== 'function') {
        switcherIconDom.value = renderNode(props.switcherIcon || cloneSharedNode(switcherIcon))
        return switcherIcon !== false
      }

      // Not used by the function itself: a new one means that it has to run again
      void props.onMouseMove
      const nodeProps = new Proxy(props, {
        get: (target, key) => key === 'isLeaf' ? isLeaf : Reflect.get(target, key),
      })
      let shown = true
      switcherIconDom.value = renderNode(() => {
        const node = switcherIcon(nodeProps)
        shown = node !== false
        return node
      })
      return shown
    },
    getSwitcher: () => switcherIconDom.value,
  }
}
