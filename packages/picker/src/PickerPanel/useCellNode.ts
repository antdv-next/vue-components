import type { CellRender, CellRenderInfo } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { Fragment, h } from 'vue'

export type RenderCell = (
  cellRender: CellRender<any>,
  value: any,
  info: Omit<CellRenderInfo<any>, 'originNode'>,
  innerCls: string,
  getText: () => any,
) => any

/** Renders the content of a cell with `cellRender`. Vapor uses `useCellNode.vapor.ts`. */
export default function useCellNode(): RenderCell {
  const renderNode = useRenderNode()

  return (cellRender, value, info, innerCls, getText) => {
    // An element, since users clone it with other props
    const originNode = h('div', { class: innerCls }, [getText()])
    const node = renderNode(() => cellRender(value, Object.assign(info, { originNode })))
    // The key of the `v-if` branch would replace the one that the user gave
    return node?.key != null ? h(Fragment, null, [node]) : node
  }
}
