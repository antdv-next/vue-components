import type { RenderProps } from '../interface'
import type { HandleContentOptions } from './useHandleContent'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import HandleNode from './HandleNode.vue'

/**
 * `useHandleContent` for Vapor. The arguments are getters: the function runs again, and
 * makes new elements, only for what it reads itself. What a component or a `createNode`
 * in it reads, updates in place, which also keeps the focus while the value changes.
 */
export default function useHandleContent({ props, attrs, nodeProps, nodeRef }: HandleContentOptions) {
  const renderNode = useRenderNode()

  // `null` is left out, it can come after the element that follows
  const setNode = (el: any) => {
    if (el)
      nodeRef.value = el
  }
  const mergedProps = computed(() => {
    const { style, ...rest } = attrs
    return { ...nodeProps.value, style: [nodeProps.value.style, style], ...rest, setNode }
  })

  const getRenderProps = (): RenderProps => {
    let node: any
    return {
      index: props.valueIndex,
      get prefixCls() { return props.prefixCls },
      get value() { return props.value },
      get dragging() { return props.dragging },
      get draggingDelete() { return props.draggingDelete },
      get node() { return node ??= createNode(HandleNode, () => mergedProps.value) },
    }
  }

  const getContent = (): any => props.render ? renderNode(props.render, getRenderProps()) : HandleNode

  // The attributes are on the default node already
  return [getContent, () => props.render ? {} : mergedProps.value] as const
}
