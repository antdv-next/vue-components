import type { Ref } from 'vue'
import type { DotsProps } from '../interface'
import createNode from '@v-c/util/dist/createNode'
import BoundNode from '../BoundNode.vue'
import DotButton from '../DotButton.vue'
import DotItem from '../DotItem.vue'
import { isDotActive } from '../utils/dotUtils'

/** `useDots` for Vapor. What is read in `render` creates the content again, the rest updates it. */
export default function useDots(
  props: DotsProps,
  dotCount: Readonly<Ref<number>>,
  listProps: Readonly<Ref<Record<string, any>>>,
  onDotClick: (index: number, e: MouseEvent) => void,
) {
  const renderPaging = (index: number) => {
    const bind = { onClick: (e: MouseEvent) => onDotClick(index, e) }
    const render = () => {
      if (!props.customPaging)
        return createNode(DotButton, () => ({ index }))
      const paging: any = props.customPaging(index)
      return paging && typeof paging === 'object' && !Array.isArray(paging)
        ? paging
        : createNode(DotButton, () => ({ index, type: 'button' }))
    }
    return createNode(BoundNode, () => ({ bind, render }))
  }

  const renderList = () => {
    const render = () => props.appendDots!(Array.from({ length: dotCount.value }, (_, index) => {
      const renderContent = () => renderPaging(index)
      return createNode(DotItem, () => ({ active: isDotActive(props, index), renderContent }))
    }))
    return createNode(BoundNode, () => ({ bind: listProps.value, render }))
  }

  return { renderPaging, renderList }
}
