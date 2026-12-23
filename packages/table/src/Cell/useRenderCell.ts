import type { Slots, VNode } from 'vue'
import type { CellContent } from './content'
import type { CellProps } from './interface'
import { createVNode, isVNode, toRaw } from 'vue'

/**
 * Renders a whole cell. A table has more cells than anything else, and a template would
 * need a `<component :is>` with a slot in it, and a Fragment around the text of each.
 *
 * There is none in Vapor, where the template of `index.vue` updates in smaller parts.
 */
export default function useRenderCell(
  props: CellProps<any>,
  slots: Slots,
  readContent: () => CellContent,
  getCellAttrs: (content: CellContent, hasAppend: boolean) => Record<string, any> | undefined,
): (() => VNode | null) | undefined {
  return () => {
    const { component = 'td', ellipsis, prefixCls, fixedStartShadow, fixedEndShadow, appendNode } = toRaw(props)
    const mergedAppendNode = appendNode ?? slots.appendNode?.()
    const content = readContent()
    const attrs = getCellAttrs(content, !!mergedAppendNode)
    if (!attrs) {
      return null
    }

    let mergedChildNode = content.rawChildNode
    if (typeof mergedChildNode === 'object' && !Array.isArray(mergedChildNode) && !isVNode(mergedChildNode)) {
      mergedChildNode = null
    }
    if (ellipsis && (fixedStartShadow || fixedEndShadow)) {
      mergedChildNode = createVNode('span', { class: `${prefixCls}-cell-content` }, [mergedChildNode])
    }

    const children = [mergedAppendNode, mergedChildNode]
    return createVNode(component, attrs, typeof component === 'string' ? children : { default: () => children })
  }
}
