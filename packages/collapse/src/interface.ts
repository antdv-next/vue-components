import type { Key, VueNode } from '@v-c/util/dist/type'
import type {
  CSSProperties,
  Ref,
  TransitionProps,
} from 'vue'

export type SemanticName = 'header' | 'title' | 'body' | 'icon'

/** A function is rendered with what it returns. */
export type PanelNode = VueNode | (() => VueNode)

export interface CollapsePanelProps {
  id?: string
  header?: PanelNode
  prefixCls?: string
  headerClass?: string
  showArrow?: boolean
  class?: string
  classNames?: Partial<Record<SemanticName, string>>
  style?: object
  styles?: Partial<Record<SemanticName, CSSProperties>>
  isActive?: boolean
  openMotion?: TransitionProps
  destroyOnHidden?: boolean
  accordion?: boolean
  forceRender?: boolean
  extra?: PanelNode
  onItemClick?: (panelKey: Key) => void
  expandIcon?: (props: object) => any
  panelKey?: Key
  role?: string
  collapsible?: CollapsibleType
  children?: PanelNode
}

export type CollapsibleType = 'header' | 'icon' | 'disabled'

export interface ItemType
  extends Omit<
    CollapsePanelProps,
    | 'header' // alias of label
    | 'prefixCls'
    | 'panelKey' // alias of key
    | 'isActive'
    | 'accordion'
    | 'openMotion'
    | 'expandIcon'
  > {
  key?: CollapsePanelProps['panelKey']
  label?: CollapsePanelProps['header']
  ref?: Ref<HTMLDivElement>
}

export interface CollapseProps {
  prefixCls?: string
  activeKey?: Key | Key[]
  defaultActiveKey?: Key | Key[]
  openMotion?: TransitionProps
  onChange?: (key: Key[]) => void
  accordion?: boolean
  destroyOnHidden?: boolean
  expandIcon?: (props: object) => any
  collapsible?: CollapsibleType
  /**
   * Collapse items content
   * @since 3.6.0
   */
  items?: ItemType[]
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
}

export type {
  Key,
}
