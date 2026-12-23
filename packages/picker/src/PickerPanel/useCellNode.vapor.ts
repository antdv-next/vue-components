import type { CellRenderInfo } from '../interface'
import type { RenderCell } from './useCellNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** The `originNode` of Vapor is a DOM element, created when it is read. */
export default function useCellNode(): RenderCell {
  const renderNode = useRenderNode()

  return (cellRender, value, info, innerCls, getText) => renderNode(() => {
    let originNode: HTMLElement | undefined
    Object.defineProperty(info, 'originNode', {
      configurable: true,
      enumerable: true,
      get() {
        if (!originNode) {
          originNode = document.createElement('div')
          originNode.className = innerCls
          originNode.textContent = String(getText() ?? '')
        }
        return originNode
      },
    })
    return cellRender(value, info as CellRenderInfo<any>)
  })
}
