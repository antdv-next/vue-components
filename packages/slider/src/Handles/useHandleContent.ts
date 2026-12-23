import type { ComputedRef, Ref } from 'vue'
import type { RenderProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { h } from 'vue'

export interface HandleContentOptions {
  props: Readonly<Omit<RenderProps, 'node' | 'index'> & {
    valueIndex: number | null
    render?: (props: RenderProps) => any
  }>
  /** Attributes of the component. They go to the root of what is rendered. */
  attrs: Record<string, any>
  nodeProps: ComputedRef<Record<string, any>>
  nodeRef: Ref<HTMLElement | undefined>
}

/**
 * What a handle renders, for `<component :is>`, and the attributes for that. Not a
 * `v-if` in the template: its key would replace the one of the custom node.
 *
 * Here the default node is a vnode of the element itself, as users clone it and read
 * its `props`. Vapor uses `useHandleContent.vapor.ts` in its place.
 */
export default function useHandleContent({ props, attrs, nodeProps, nodeRef }: HandleContentOptions) {
  const renderNode = useRenderNode()

  const getContent = (): any => {
    const node = h('div', { ref: nodeRef, ...nodeProps.value })
    const { render, valueIndex, prefixCls, value, dragging, draggingDelete } = props
    return render
      ? renderNode(render, { index: valueIndex, prefixCls, value, dragging, draggingDelete, node })
      : node
  }

  return [getContent, () => attrs] as const
}
