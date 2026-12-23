import type { ModalRenderProps } from './ModalRender'
import renderAround from '@v-c/util/dist/renderAround'
// @ts-expect-error only in Vue 3.6
import { createSlot } from 'vue'

/**
 * `ModalRender` for Vapor. The element is created once and belongs to this component,
 * so the content keeps its state when `render` runs again.
 */
export default {
  __vapor: true,
  name: 'ModalRender',
  props: ['render'],
  setup(props: ModalRenderProps) {
    const { nodes: content } = createSlot('default')
    return renderAround(content, () => props.render)
  },
}
