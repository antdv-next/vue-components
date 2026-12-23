import type { MouseEventHandler } from '@v-c/util/dist/EventInterface'
import type { Key as VCKey, VueNode } from '@v-c/util/dist/type'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { ScrollTo as VirtualListScrollTo } from '@v-c/virtual-list'
import type { CSSProperties, VNode } from 'vue'
import type { DraggableConfig, DraggableFn, NodeDragEventParams, NodeMouseEventHandler, NodeMouseEventParams, SemanticName } from './contextTypes'
import type { AllowDrop } from './util'
import type { TreeNodeRequiredProps } from './utils/dataUtil'

export type Key = VCKey

type VirtualListScrollConfig = Exclude<NonNullable<Parameters<VirtualListScrollTo>[0]>, number>
type TreeScrollConfig
  = | (VirtualListScrollConfig & { autoExpand?: never })
    | (VirtualListScrollConfig & { key: Key, autoExpand?: boolean })

export type ScrollTo = (scroll?: number | TreeScrollConfig | null) => void

/**
 * Typescript not support `bigint` as index type yet.
 * We use this to mark the `bigint` type is for `Key` usage.
 * It's safe to remove this when typescript fix:
 * https://github.com/microsoft/TypeScript/issues/50217
 */
export type SafeKey = Exclude<Key, bigint>

export interface TreeNodeProps<TreeDataType extends BasicDataNode = DataNode> {
  eventKey?: Key // Pass by parent
  prefixCls?: string
  className?: string
  style?: CSSProperties
  id?: Key
  treeId?: string

  // By parent
  expanded?: boolean
  selected?: boolean
  checked?: boolean
  loaded?: boolean
  loading?: boolean
  halfChecked?: boolean

  title?: VueNode | ((data: TreeDataType) => VueNode)
  dragOver?: boolean
  dragOverGapTop?: boolean
  dragOverGapBottom?: boolean
  pos?: string
  domRef?: HTMLDivElement
  /** New added in Tree for easy data access */
  data?: TreeDataType
  isStart?: boolean[]
  isEnd?: boolean[]
  active?: boolean
  onMouseMove?: MouseEventHandler

  // By user
  isLeaf?: boolean
  checkable?: boolean
  selectable?: boolean
  disabled?: boolean
  disableCheckbox?: boolean
  icon?: IconType
  switcherIcon?: IconType
  children?: VueNode
}

export type IconType = VueNode | ((props: TreeNodeProps) => VueNode)

/**
 * A `switcherIcon` function renders again with every render of the tree, unless it is marked
 * as `pure`: its result then only depends on its argument and on reactive state.
 */
export type SwitcherIconRender = ((props: TreeNodeProps) => VueNode) & { pure?: boolean }

/** For fieldNames, we provides a abstract interface */
export interface BasicDataNode {
  checkable?: boolean
  disabled?: boolean
  disableCheckbox?: boolean
  icon?: IconType
  isLeaf?: boolean
  selectable?: boolean
  switcherIcon?: IconType

  /** Set style of TreeNode. This is not recommend if you don't have any force requirement */
  className?: string
  style?: CSSProperties
  [key: string]: any
}

/** Provide a wrap type define for developer to wrap with customize fieldNames data type */
export type FieldDataNode<T, ChildFieldName extends string = 'children'> = BasicDataNode
  & T
  & Partial<Record<ChildFieldName, FieldDataNode<T, ChildFieldName>[]>>

export type DataNode = FieldDataNode<{
  key: Key
  title?: VueNode | ((data: DataNode) => VueNode)
}>

export type EventDataNode<TreeDataType> = {
  key: Key
  expanded: boolean
  selected: boolean
  checked: boolean
  loaded: boolean
  loading: boolean
  halfChecked: boolean
  dragOver: boolean
  dragOverGapTop: boolean
  dragOverGapBottom: boolean
  pos: string
  active: boolean
} & TreeDataType
& BasicDataNode

export type NodeElement = VNode & {
  type: any & {
    isTreeNode?: boolean
  }
}

export interface Entity {
  node: NodeElement
  index: number
  key: Key
  pos: string
  parent?: Entity
  children?: Entity[]
}

export interface DataEntity<TreeDataType extends BasicDataNode = any>
  extends Omit<Entity, 'node' | 'parent' | 'children'> {
  node: TreeDataType
  nodes: TreeDataType[]
  parent?: DataEntity<TreeDataType>
  children?: DataEntity<TreeDataType>[]
  level: number
}

export type KeyEntities<DateType extends BasicDataNode = any> = Record<string, DataEntity<DateType>>

export interface FlattenNode<TreeDataType extends BasicDataNode = DataNode> {
  parent: FlattenNode<TreeDataType> | null
  children: FlattenNode<TreeDataType>[]
  pos: string
  data: TreeDataType
  title: VueNode
  key: Key
  isStart: boolean[]
  isEnd: boolean[]
}

export type GetKey<RecordType> = (record: RecordType, index?: number) => Key

export type GetCheckDisabled<RecordType> = (record: RecordType) => boolean

export type Direction = 'ltr' | 'rtl' | undefined

export interface FieldNames {
  title?: string
  /** @private Internal usage for `vc-tree-select`, safe to remove if no need */
  _title?: string[]
  key?: string
  children?: string
}

export interface CheckInfo<TreeDataType extends BasicDataNode = DataNode> {
  event: 'check'
  node: EventDataNode<TreeDataType>
  checked: boolean
  nativeEvent: MouseEvent
  checkedNodes: TreeDataType[]
  checkedNodesPositions?: { node: TreeDataType, pos: string }[]
  halfCheckedKeys?: Key[]
}

export type DraggableUnion = DraggableFn | boolean | DraggableConfig

export type ExpandAction = false | 'click' | 'doubleClick'

export interface TreeProps<TreeDataType extends BasicDataNode = DataNode> {
  prefixCls?: string
  className?: string
  style?: CSSProperties
  styles?: Partial<Record<SemanticName, CSSProperties>>
  classNames?: Partial<Record<SemanticName, string>>
  focusable?: boolean
  activeKey?: Key | null
  tabIndex?: number
  treeData?: TreeDataType[] // Generate treeNode by children
  fieldNames?: FieldNames
  showLine?: boolean
  showIcon?: boolean
  icon?: IconType
  selectable?: boolean
  expandAction?: ExpandAction
  disabled?: boolean
  multiple?: boolean
  checkable?: boolean | VueNode | (() => VueNode)
  checkStrictly?: boolean
  draggable?: DraggableUnion
  defaultExpandParent?: boolean
  autoExpandParent?: boolean
  defaultExpandAll?: boolean
  defaultExpandedKeys?: Key[]
  expandedKeys?: Key[]
  defaultCheckedKeys?: Key[]
  checkedKeys?: Key[] | { checked: Key[], halfChecked: Key[] }
  defaultSelectedKeys?: Key[]
  selectedKeys?: Key[]
  allowDrop?: AllowDrop<TreeDataType>
  titleRender?: (node: TreeDataType) => any
  dropIndicatorRender?: (props: {
    dropPosition: -1 | 0 | 1
    dropLevelOffset: number
    indent: number
    prefixCls: string
    direction: Direction
  }) => any
  onMouseDown?: (e: MouseEvent) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onKeyDown?: (e: KeyboardEvent) => void
  onContextMenu?: (e: MouseEvent) => void
  onClick?: NodeMouseEventHandler<TreeDataType>
  onDoubleClick?: NodeMouseEventHandler<TreeDataType>
  onScroll?: (e: Event) => void
  onExpand?: (expandedKeys: Key[], info: {
    node: EventDataNode<TreeDataType>
    expanded: boolean
    nativeEvent: MouseEvent
  }) => void
  onCheck?: (checked: { checked: Key[], halfChecked: Key[] } | Key[], info: CheckInfo<TreeDataType>) => void
  onSelect?: (
    selectedKeys: Key[],
    info: {
      event: 'select'
      selected: boolean
      node: EventDataNode<TreeDataType>
      selectedNodes: TreeDataType[]
      nativeEvent: MouseEvent
    },
  ) => void
  onLoad?: (
    loadKeys: Key[],
    info: {
      event: 'load'
      node: EventDataNode<TreeDataType>
    },
  ) => void
  loadData?: (treeNode: EventDataNode<TreeDataType>) => Promise<void>
  loadedKeys?: Key[]
  onMouseEnter?: (info: NodeMouseEventParams<TreeDataType>) => void
  onMouseLeave?: (info: NodeMouseEventParams<TreeDataType>) => void
  onRightClick?: (info: { event: MouseEvent, node: EventDataNode<TreeDataType> }) => void
  onDragStart?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragEnter?: (info: NodeDragEventParams<TreeDataType> & { expandedKeys: Key[] }) => void
  onDragOver?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragLeave?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragEnd?: (info: NodeDragEventParams<TreeDataType>) => void
  onDrop?: (info: NodeDragEventParams<TreeDataType> & {
    dragNode: EventDataNode<TreeDataType>
    dragNodesKeys: Key[]
    dropPosition: number
    dropToGap: boolean
  }) => void
  /**
   * Used for `vc-tree-select` only.
   * Do not use in your production code directly since this will be refactor.
   */
  onActiveChange?: (key: Key | null) => void
  filterTreeNode?: (treeNode: EventDataNode<TreeDataType>) => boolean
  motion?: CSSMotionProps
  switcherIcon?: IconType

  // Virtual List
  height?: number
  itemHeight?: number
  scrollWidth?: number
  itemScrollOffset?: number
  virtual?: boolean

  // direction for drag logic
  direction?: Direction

  rootClassName?: string
  rootStyle?: CSSProperties
}

export interface TreeRef {
  scrollTo: ScrollTo
  onKeyDown: (event: any) => void
}

export interface NodeListRef {
  scrollTo: ScrollTo
  getIndentWidth: () => number
}

export interface NodeListProps {
  prefixCls: string
  style?: any
  data?: FlattenNode[]
  focusable?: boolean
  tabIndex?: number
  selectable?: boolean
  checkable?: boolean
  disabled?: boolean

  expandedKeys: Key[]
  selectedKeys: Key[]
  checkedKeys: Key[]
  loadedKeys: Key[]
  loadingKeys: Key[]
  halfCheckedKeys: Key[]
  keyEntities: KeyEntities

  dragging?: boolean
  dragOverNodeKey: Key | null
  dropPosition: number | null
  motion?: CSSMotionProps

  // Virtual list
  height?: number
  itemHeight?: number
  virtual?: boolean
  scrollWidth?: number

  activeItem?: FlattenNode | null

  onKeyDown?: (e: KeyboardEvent) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onMouseDown?: (e: MouseEvent) => void
  onActiveChange?: (key: Key | null) => void

  onListChangeStart?: () => void
  onListChangeEnd?: () => void

  onContextmenu?: (e: MouseEvent) => void
  onScroll?: (e: Event) => void
}

export interface MotionTreeNodeProps {
  motion?: CSSMotionProps
  motionNodes: FlattenNode[]
  motionType?: 'show' | 'hide' | null
  onMotionStart?: () => void
  onMotionEnd?: () => void
  treeNodeRequiredProps: TreeNodeRequiredProps
  treeId?: string
}
