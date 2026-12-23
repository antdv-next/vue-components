import type { DrawerRenderProps } from './DrawerRender'
import renderAround from '@v-c/util/dist/renderAround'
// @ts-expect-error only in Vue 3.6
import { createSlot, insert } from 'vue'

/**
 * `DrawerRender` for Vapor. The panel is created once and belongs to this component, so its
 * content keeps its state when `render` runs again.
 */
export default {
  __vapor: true,
  name: 'DrawerRender',
  props: ['render'],
  setup(props: DrawerRenderProps) {
    const { nodes: panel } = createSlot('default')
    // Only the element is given away: a component is unmounted along with what `render` returned
    insert(panel, document.createDocumentFragment())
    return renderAround(panel.block, () => props.render)
  },
}
