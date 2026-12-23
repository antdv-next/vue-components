import type { TreeContextProps } from '../contextTypes'
import type { TreeNodeProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import { setBlockTracking, toRaw } from 'vue'

/**
 * What the user gives to show in a node, for `<component :is>`. Vapor uses
 * `useNodeContent.vapor.ts` in its place.
 */
export default function useNodeContent(props: TreeNodeProps<any>, context: TreeContextProps<any>) {
  const renderNode = useRenderNode()
  let switcherIconDom: any

  /** The node is removed and rendered again when it is collapsed or scrolled away, hence the clone. */
  const renderContent = (content: any, ...args: any[]) =>
    renderNode(typeof content === 'function' ? content : cloneFreshVNode(content), ...args)

  return {
    renderContent,
    /** For content that all the nodes show. */
    renderShared: renderContent,
    renderTitle: (title: any) => {
      if (typeof title === 'function')
        return renderNode(title, props.data)
      if (!context.titleRender)
        return renderContent(title)
      return renderNode(() => {
        const titleNode = context.titleRender!(props.data)
        const nodes = filterEmpty(Array.isArray(titleNode) ? titleNode : [titleNode]).filter(Boolean)
        return nodes.length ? nodes : title
      })
    },
    /** Runs the function of the user, once per render. There is no switcher when it returns `false`. */
    hasSwitcher: (isLeaf: boolean) => {
      const switcherIcon: any = props.switcherIcon || context.switcherIcon
      if (typeof switcherIcon !== 'function') {
        switcherIconDom = cloneFreshVNode(switcherIcon)
      }
      else {
        // A template calls this with its block open, which collects every component vnode that is
        // created. One that is cloned and never rendered itself would break the next patch.
        setBlockTracking(-1)
        try {
          switcherIconDom = switcherIcon({ ...toRaw(props), isLeaf })
        }
        finally {
          setBlockTracking(1)
        }
      }
      return switcherIconDom !== false
    },
    getSwitcher: () => renderNode(switcherIconDom),
  }
}
