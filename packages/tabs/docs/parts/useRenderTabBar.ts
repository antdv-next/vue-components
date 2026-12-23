import createNode from '@v-c/util/dist/createNode'
import DragTabWrapper from './DragTabWrapper.vue'

export function useRenderTabBar(
  onDragStart: (key: string) => void,
  onDrop: (key: string) => void,
  onDragEnd?: () => void,
) {
  const children = (node: any) => createNode(
    DragTabWrapper,
    () => ({ onDragStart, onDrop, onDragEnd }),
    { default: () => node },
  )

  return (props: Record<string, any>, DefaultTabBar: any) =>
    createNode(DefaultTabBar, () => ({ ...props, children }))
}
