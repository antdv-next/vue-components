import type { ContentReader } from './useContent'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import { getNodeKey } from '../utils/commonUtil'

function isEmptyContent(node: any): boolean {
  if (Array.isArray(node))
    return node.every(isEmptyContent)
  if (node && typeof node === 'object') {
    return node instanceof Comment
      || (node instanceof Text && !node.data.trim())
      || (Array.isArray(node.nodes) && isEmptyContent(node.nodes))
  }
  return node == null || typeof node === 'boolean' || (typeof node === 'string' && !node.trim())
}

/** `useContent` for Vapor, where the content and what is around it update on their own. */
export default function useContent(getSource: () => any, getArg: () => any = () => undefined): ContentReader {
  const renderNode = useRenderNode()
  const result = computed(() => {
    const source = getSource()
    if (typeof source !== 'function' || source.__vapor)
      return { content: source, node: source?.__vapor ? source : renderNode(source) }
    let content: any
    const node = renderNode(() => content = source(getArg()))
    return { content, node }
  })

  return {
    read: () => result.value.content,
    hasContent: () => !isEmptyContent(result.value.content),
    getNode: () => result.value.node,
    getKey: () => getNodeKey(result.value.content),
    getContent: () => {
      const { content, node } = result.value
      if (isEmptyContent(content))
        return undefined
      // Text stays text, which users may put into anything
      return typeof content === 'object' || typeof content === 'function' ? node : content
    },
  }
}
