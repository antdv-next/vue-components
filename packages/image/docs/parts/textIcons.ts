import createNode from '@v-c/util/dist/createNode'
import TextIcon from './TextIcon.vue'

const icon = (text: string) => () => createNode(TextIcon, () => ({ text }))

export default {
  rotateLeft: icon('↺'),
  rotateRight: icon('↻'),
  zoomIn: icon('+'),
  zoomOut: icon('−'),
  close: icon('✕'),
  left: icon('‹'),
  right: icon('›'),
  flipX: icon('↔'),
  flipY: icon('↕'),
}
