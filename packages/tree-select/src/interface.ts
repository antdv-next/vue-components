import type { BaseSelectPropsWithoutPrivate, BaseSelectSemanticName } from '@v-c/select'
import type { ExpandAction, IconType, Key, DataNode as TreeDataNode } from '@v-c/tree'
import type { VueNode } from '@v-c/util'
import type { CSSProperties } from 'vue'
import type { CheckedStrategy } from './utils/strategyUtil'

export type { Key }

export type SafeKey = Key

export interface DataNode extends Record<string, any>, Omit<TreeDataNode, 'key' | 'children'> {
  key?: Key
  value?: Key
  children?: DataNode[]
}

export type SelectSource = 'option' | 'selection' | 'input' | 'clear'

export interface LabeledValueType {
  key?: Key
  value?: Key
  label?: any
  /** Only works on `treeCheckStrictly` */
  halfChecked?: boolean
}

export type DefaultValueType = Key | LabeledValueType | (Key | LabeledValueType)[]

export interface LegacyDataNode extends DataNode {
  props: any
}

export interface FlattenDataNode {
  data: DataNode
  key: Key
  value: Key
  level: number
  parent?: FlattenDataNode
}

export interface SimpleModeConfig {
  id?: string
  pId?: string
  rootPId?: SafeKey | null
}

/** @deprecated This is only used for legacy compatible. Not works on new code. */
export interface LegacyCheckedNode {
  pos: string
  node: any
  children?: LegacyCheckedNode[]
}

export interface ChangeEventExtra {
  /** @deprecated Please save prev value by control logic instead */
  preValue: LabeledValueType[]
  triggerValue: Key
  /** @deprecated Use `onSelect` or `onDeselect` instead. */
  selected?: boolean
  /** @deprecated Use `onSelect` or `onDeselect` instead. */
  checked?: boolean

  // Not sure if exist user still use this. We have to keep but not recommend user to use
  /** @deprecated This prop not work as react node anymore. */
  triggerNode: any
  /** @deprecated This prop not work as react node anymore. */
  allCheckedNodes: LegacyCheckedNode[]
}

export interface FieldNames {
  value?: string
  label?: string
  children?: string
  _title?: string[]
}

export type SemanticName = BaseSelectSemanticName
export type PopupSemantic = 'item' | 'itemTitle'

export interface SearchConfig {
  searchValue?: string
  onSearch?: (value: string) => void
  autoClearSearchValue?: boolean
  filterTreeNode?: boolean | ((inputValue: string, treeNode: DataNode) => boolean)
  treeNodeFilterProp?: string
}

export interface TreeSelectProps<ValueType = any, OptionType extends DataNode = DataNode>
  extends Omit<BaseSelectPropsWithoutPrivate, 'mode' | 'classNames' | 'styles' | 'showSearch'> {
  prefixCls?: string
  id?: string
  classNames?: Partial<Record<SemanticName, string>> & {
    popup?: Partial<Record<PopupSemantic, string>>
  }
  styles?: Partial<Record<SemanticName, CSSProperties>> & {
    popup?: Partial<Record<PopupSemantic, CSSProperties>>
  }

  // >>> Value
  value?: ValueType
  defaultValue?: ValueType
  onChange?: (value: ValueType, labelList: VueNode[] | null, extra: any) => void

  // >>> Search
  showSearch?: boolean | SearchConfig
  /** @deprecated Use `showSearch.searchValue` instead */
  searchValue?: string
  /** @deprecated Use `showSearch.searchValue` instead */
  inputValue?: string
  /** @deprecated Use `showSearch.onSearch` instead */
  onSearch?: (value: string) => void
  /** @deprecated Use `showSearch.autoClearSearchValue` instead */
  autoClearSearchValue?: boolean
  /** @deprecated Use `showSearch.filterTreeNode` instead */
  filterTreeNode?: boolean | ((inputValue: string, treeNode: DataNode) => boolean)
  /** @deprecated Use `showSearch.treeNodeFilterProp` instead */
  treeNodeFilterProp?: string

  // >>> Select
  onSelect?: (value: ValueType, option: OptionType) => void
  onDeselect?: (value: ValueType, option: OptionType) => void

  // >>> Selector
  showCheckedStrategy?: CheckedStrategy
  treeNodeLabelProp?: string

  // >>> Field Names
  fieldNames?: FieldNames

  // >>> Mode
  multiple?: boolean
  treeCheckable?: boolean | VueNode
  treeCheckStrictly?: boolean
  labelInValue?: boolean
  maxCount?: number

  // >>> Data
  treeData?: OptionType[]
  treeDataSimpleMode?: boolean | SimpleModeConfig
  loadData?: (dataNode: any) => Promise<unknown>
  treeLoadedKeys?: SafeKey[]
  onTreeLoad?: (loadedKeys: SafeKey[]) => void

  // >>> Expanded
  treeDefaultExpandAll?: boolean
  treeExpandedKeys?: SafeKey[]
  treeDefaultExpandedKeys?: SafeKey[]
  onTreeExpand?: (expandedKeys: SafeKey[]) => void
  treeExpandAction?: ExpandAction

  // >>> Options
  virtual?: boolean
  listHeight?: number
  listItemHeight?: number
  listItemScrollOffset?: number
  onPopupVisibleChange?: (open: boolean) => void
  treeTitleRender?: (node: OptionType) => VueNode

  // >>> Tree
  treeLine?: boolean
  treeIcon?: IconType
  showTreeIcon?: boolean
  switcherIcon?: IconType
  treeMotion?: any

  onPopupScroll?: (event: Event) => void
  popupMatchSelectWidth?: boolean | number
}
