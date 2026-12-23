import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { getNodeKey } from '../utils/commonUtil'
import useRenderCall from './useRenderCall'

export interface ContentReader {
  /** The content, or what its function returns. That is called once per render, by this. */
  read: () => any
  /** Whether there is anything to see. Does `read`. */
  hasContent: () => boolean
  /** For `<component :is>`. Comes after `read`, like the ones below. */
  getNode: () => any
  /** Bind it next to a `v-if`, which gives the node another key otherwise */
  getKey: () => PropertyKey | undefined
  /** What `read` has returned, to pass it on */
  getContent: () => any
}

function isEmptyContent(node: any): boolean {
  if (Array.isArray(node))
    return filterEmpty(node).every(isEmptyContent)
  return node == null || typeof node === 'boolean' || (typeof node === 'string' && !node.trim())
}

/**
 * Content that is given by the user, perhaps as a function, and decides about what is around
 * it. Vapor uses `useContent.vapor.ts` in its place.
 */
export default function useContent(getSource: () => any, getArg: () => any = () => undefined): ContentReader {
  const renderNode = useRenderNode()
  const call = useRenderCall()
  let content: any

  function read() {
    const source = getSource()
    content = typeof source === 'function' ? call(() => source(getArg())) : source
    return content
  }

  return {
    read,
    hasContent: () => !isEmptyContent([read()]),
    getNode: () => renderNode(content),
    getKey: () => getNodeKey(content),
    getContent: () => content,
  }
}
