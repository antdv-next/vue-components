import type { StarProps } from './interface'
import { warning } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVNode } from 'vue'

/** A node is in one place at a time, and to remove it from another one would throw. */
function cloneCharacterNode(node: any): any {
  if (Array.isArray(node))
    return node.map(cloneCharacterNode)
  // Vue clones a vnode that is mounted already
  if (isVNode(node))
    return node

  const isNode = node instanceof Node
  // What `createNode` returns
  const isInstance = !isNode && !!node && typeof node === 'object' && 'block' in node
  warning(!isNode && !isInstance, '`character` of Rate is shown several times, but a DOM node or a component instance can be in one place only. Pass a function or a component instead.')
  return isNode ? node.cloneNode(true) : isInstance ? null : node
}

/** `useCharacter` for Vapor, where a function is called for each of the two places. */
export default function useCharacter(props: StarProps) {
  const renderNode = useRenderNode()
  // Getters, so that a new value only matters to a function that reads it
  const info: StarProps = {
    get disabled() { return props.disabled },
    get prefixCls() { return props.prefixCls },
    get index() { return props.index },
    get count() { return props.count },
    get value() { return props.value },
  }

  return (_position: 'first' | 'second') => {
    const { character } = props
    return typeof character === 'function'
      ? renderNode(character, info)
      : renderNode(cloneCharacterNode(character))
  }
}
