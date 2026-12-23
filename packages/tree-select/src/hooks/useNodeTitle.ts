import type { DataNode, TreeSelectProps } from '../interface'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { setBlockTracking } from 'vue'

export interface NodeTitle {
  /** What `treeTitleRender` returns, or `undefined` if it is empty */
  renderTitle: (node: DataNode) => any
  /** A title of the data, as a label */
  toLabel: (title: any, node: DataNode) => any
}

/** The title of a node as the label of a value. Vapor uses `useNodeTitle.vapor.ts` in its place. */
export default function useNodeTitle(getTitleRender: () => TreeSelectProps['treeTitleRender']): NodeTitle {
  return {
    renderTitle: (node) => {
      // A template reads the labels with its block open, which collects every component vnode that
      // is created. One that is cloned and never rendered itself would break the next patch.
      let title: any
      setBlockTracking(-1)
      try {
        title = getTitleRender()?.(node)
      }
      finally {
        setBlockTracking(1)
      }
      if (typeof title === 'string' || typeof title === 'number') {
        return title
      }
      const nodes = filterEmpty(Array.isArray(title) ? title : [title])
      return nodes.length > 1 ? nodes : nodes[0]
    },
    toLabel: title => title,
  }
}
