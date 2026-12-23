import type { FunctionalComponent } from 'vue'
import type { IDialogPropTypes } from '../../IDialogPropTypes'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

export interface ModalRenderProps {
  render?: IDialogPropTypes['modalRender']
}

const renderNode = useRenderNode()

/**
 * Renders the only element of its slot, through `render` if there is one. That gets the
 * vnode itself, not one of a component, so it can read and clone it.
 * Vapor uses `ModalRender.vapor.ts` in its place.
 */
const ModalRender: FunctionalComponent<ModalRenderProps> = ({ render }, { slots }) => {
  const [content] = slots.default!()
  return render ? renderNode(render, content) : content
}
ModalRender.props = ['render']

export default ModalRender
