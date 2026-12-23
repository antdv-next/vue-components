import type { FunctionalComponent } from 'vue'
import { createVNode } from 'vue'

export interface CustomNodeProps {
  /** Any of what `components` takes: a tag, a component or a node */
  node: any
  /** Props, attributes and listeners for it. Merged with those that a node has. */
  bind: Record<string, any>
  /** Called with the element or the component, and with `null` once it is gone */
  setRef: (node: any) => void
}

/** Renders a node of the user with more props. Vapor uses `CustomNode.vapor.ts` in its place. */
const CustomNode: FunctionalComponent<CustomNodeProps> = ({ node, bind, setRef }) =>
  createVNode(node, { ...bind, ref: setRef })

CustomNode.props = ['node', 'bind', 'setRef']
CustomNode.inheritAttrs = false

export default CustomNode
