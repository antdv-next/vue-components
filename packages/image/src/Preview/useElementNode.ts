import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { createVNode, h, isVNode } from 'vue'

export interface ElementNodeOptions {
  tag: 'img' | 'button' | 'div'
  key?: string
  /** Attributes and listeners. This and the ones below are getters for Vapor to follow. */
  getProps: () => Record<string, any>
  /** What a button shows */
  getContent?: () => any
  /** The default nodes in a `div` */
  getChildren?: () => any[]
  /** Called with the new element, or with `null` and the one that is gone */
  setNode?: (el: any, gone?: any) => void
}

/**
 * Creates the default nodes for `imageRender` and `actionsRender`. They are vnodes of the
 * elements themselves, as users clone them and read their `props`. Vapor uses
 * `useElementNode.vapor.ts` in its place.
 */
export default function useElementNode(): (options: ElementNodeOptions) => any {
  const renderNode = useRenderNode()

  const toChild = (node: any) => {
    const isComponent = typeof node === 'function'
      || (!!node && typeof node === 'object' && !Array.isArray(node) && !isVNode(node))
    return isComponent ? createVNode(renderNode(node)) : node
  }

  return ({ tag, key, getProps, getContent, getChildren, setNode }) => h(
    tag,
    { key, ref: setNode as any, ...getProps() },
    getChildren?.() ?? (getContent && [toChild(getContent())]),
  )
}
