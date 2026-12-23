import type { FunctionalComponent } from 'vue'
import type { DrawerPopupProps } from './inter'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

export interface DrawerRenderProps {
  render?: DrawerPopupProps['drawerRender']
}

const renderNode = useRenderNode()

/**
 * Renders the panel in its slot, through `render` if there is one.
 * Vapor uses `DrawerRender.vapor.ts` in its place.
 */
const DrawerRender: FunctionalComponent<DrawerRenderProps> = ({ render }, { slots }) => {
  const [content] = slots.default!()
  return render ? renderNode(render, content) : content
}
DrawerRender.props = ['render']

export default DrawerRender
