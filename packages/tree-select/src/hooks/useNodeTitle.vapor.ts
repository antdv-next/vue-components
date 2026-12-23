import type { DataNode, TreeSelectProps } from '../interface'
import type { NodeTitle } from './useNodeTitle'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { effectScope } from 'vue'

type TitleRender = (node: any) => any

/**
 * `useNodeTitle` for Vapor, where a label that is not text is a function. The tag which shows it
 * creates and removes the nodes, also after its value left the tree and only its label is kept.
 */
export default function useNodeTitle(getTitleRender: () => TreeSelectProps['treeTitleRender']): NodeTitle {
  const renderNode = useRenderNode()

  // A tag updates when it gets another function
  const labels = new WeakMap<DataNode, { render: TitleRender, label: () => any }>()
  function createLabel(render: TitleRender, node: DataNode) {
    const label = () => render(node)
    labels.set(node, { render, label })
    return label
  }
  function getLabel(render: TitleRender, node: DataNode) {
    const cached = labels.get(node)
    return cached?.render === render ? cached.label : undefined
  }

  return {
    renderTitle: (node) => {
      const render = getTitleRender()
      if (!render)
        return undefined

      const label = getLabel(render, node)
      if (label)
        return label

      // Only to see whether it is text. What it creates goes with the scope, and is not there
      // the next time, as the function takes care of any change.
      let title: any
      const scope = effectScope(true)
      scope.run(() => renderNode(() => title = render(node as any)))
      scope.stop()

      if (typeof title === 'string' || typeof title === 'number')
        return title
      const nodes = [title].flat(Number.POSITIVE_INFINITY)
      const isEmpty = nodes.every(item => item == null || typeof item === 'boolean' || item === '' || item instanceof Comment)
      return isEmpty ? undefined : createLabel(render, node)
    },
    // The tree calls it with the data as well
    toLabel: (title, node) => typeof title === 'function' && !title.__vapor
      ? getLabel(title, node) ?? createLabel(title, node)
      : title,
  }
}
