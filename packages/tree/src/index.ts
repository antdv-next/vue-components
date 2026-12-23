import type { TreeInstance, UseTreeConfig } from './hooks/useTree'
import type {
  BasicDataNode,
  DataEntity,
  DataNode,
  EventDataNode,
  ExpandAction,
  FieldNames,
  FlattenNode,
  IconType,
  Key,
  KeyEntities,
  ScrollTo,
  SwitcherIconRender,
  TreeNodeProps,
  TreeProps,
  TreeRef,
} from './interface'
import useTree from './hooks/useTree'
import Tree from './Tree.vue'
import TreeNode from './TreeNode.vue'

export { UnstableContextKey } from './contextTypes'

export { TreeNode, useTree }
export { arrAdd, arrDel, calcDropPosition, calcSelectedKeys, conductExpandParent, getDragChildrenKeys, isFirstChild, isLastChild, parseCheckedKeys, posToArr } from './util.ts'
export { conductCheck } from './utils/conductUtil'
export { default as convertTreeToData } from './utils/convertTreeToData'
export { convertDataToEntities, fillFieldNames, flattenTreeData } from './utils/dataUtil'

export type {
  BasicDataNode,
  DataEntity,
  DataNode,
  EventDataNode,
  ExpandAction,
  FieldNames,
  FlattenNode,
  IconType,
  Key,
  KeyEntities,
  ScrollTo,
  SwitcherIconRender,
  TreeInstance,
  TreeNodeProps,
  TreeProps,
  TreeRef,
  UseTreeConfig,
}

type TreeType = typeof Tree & {
  TreeNode: typeof TreeNode
}

const ExportTree = Tree as TreeType
ExportTree.TreeNode = TreeNode

export default ExportTree
