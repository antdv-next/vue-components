import type { Ref } from 'vue'
import type { DotsProps } from '../interface'
import { cloneVNode, h, isVNode, setBlockTracking } from 'vue'
import { isDotActive } from '../utils/dotUtils'

/** Custom dots. Vapor, where nodes cannot be cloned, uses `useDots.vapor.ts`. */
export default function useDots(
  props: DotsProps,
  dotCount: Readonly<Ref<number>>,
  listProps: Readonly<Ref<Record<string, any>>>,
  onDotClick: (index: number, e: MouseEvent) => void,
) {
  const renderPaging = (index: number): any => {
    const onClick = (e: MouseEvent) => onDotClick(index, e)
    if (!props.customPaging)
      return h('button', { onClick }, index + 1)
    const paging = props.customPaging(index)
    return isVNode(paging)
      ? cloneVNode(paging, { onClick })
      : h('button', { type: 'button', onClick }, index + 1)
  }

  const renderList = (): any => {
    // The template collects the vnodes that are created meanwhile, but `appendDots` may leave them out
    setBlockTracking(-1)
    try {
      const dots = Array.from({ length: dotCount.value }, (_, index) =>
        h('li', { key: index, class: isDotActive(props, index) ? 'slick-active' : '' }, [renderPaging(index)]))
      const list = props.appendDots!(dots)
      return isVNode(list) ? cloneVNode(list, listProps.value) : list
    }
    finally {
      setBlockTracking(1)
    }
  }

  return { renderPaging, renderList }
}
