import type { ElementNodeOptions } from './useElementNode'
import createNode from '@v-c/util/dist/createNode'
import ElementNode from './ElementNode.vue'

/** `useElementNode` for Vapor, where only a component can be a default node. */
export default function useElementNode(): (options: ElementNodeOptions) => any {
  return options => createNode(ElementNode, () => options)
}
