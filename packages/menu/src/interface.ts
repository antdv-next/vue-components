import type { Key, VueNode } from '@v-c/util/dist/type'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'

/** Content, or a function that returns it. In Vapor use a function for elements and components. */
export type RenderNodeType = VueNode | (() => any)

// ========================= Options =========================
interface ItemSharedProps {
  // ref?: React.Ref<HTMLLIElement | null>
  style?: CSSProperties
  class?: string
}

export interface SubMenuType extends ItemSharedProps {
  type?: 'submenu'

  label?: RenderNodeType

  title?: string

  children: ItemType[]

  disabled?: boolean

  key: string

  rootClass?: string

  // >>>>> Icon
  itemIcon?: RenderIconType
  expandIcon?: RenderIconType

  // >>>>> Active
  onMouseEnter?: MenuHoverEventHandler
  onMouseLeave?: MenuHoverEventHandler

  // >>>>> Popup
  popupClassName?: string
  popupOffset?: number[]
  popupStyle?: CSSProperties
  popupRender?: PopupRender

  // >>>>> Events
  onClick?: MenuClickEventHandler
  onTitleClick?: (info: MenuTitleInfo) => void
  onTitleMouseEnter?: MenuHoverEventHandler
  onTitleMouseLeave?: MenuHoverEventHandler
}

export interface MenuItemType extends ItemSharedProps {
  type?: 'item'

  label?: RenderNodeType

  disabled?: boolean

  itemIcon?: RenderIconType

  extra?: RenderNodeType

  key: Key

  // >>>>> Active
  onMouseEnter?: MenuHoverEventHandler
  onMouseLeave?: MenuHoverEventHandler

  // >>>>> Events
  onClick?: MenuClickEventHandler
}

/** Info item type passed to onSelect/onClick callbacks, excluding event handlers */
export interface ItemData {
  label?: RenderNodeType
  itemIcon?: RenderIconType
  extra?: RenderNodeType
  key: Key
  title?: string
}

export interface MenuItemGroupType extends ItemSharedProps {
  type: 'group'

  label?: RenderNodeType

  children?: ItemType[]
}

export interface MenuDividerType extends ItemSharedProps {
  type: 'divider'
}

export type ItemType = SubMenuType | MenuItemType | MenuItemGroupType | MenuDividerType | null

// ========================== Basic ==========================
export type MenuMode = 'horizontal' | 'vertical' | 'inline'

export type BuiltinPlacements = Record<string, any>

export type TriggerSubMenuAction = 'click' | 'hover'

export interface RenderIconInfo {
  isSelected?: boolean
  isOpen?: boolean
  isSubMenu?: boolean
  disabled?: boolean
}

export type RenderIconType = VueNode | ((props: RenderIconInfo) => VueNode) | boolean

export interface MenuInfo {
  key: string
  keyPath: string[]
  /** @deprecated This will not support in future. You should avoid to use this */
  item: VueNode
  domEvent: MouseEvent
  itemData: ItemData
}

export interface MenuTitleInfo {
  key: string
  domEvent: MouseEvent
}

// ========================== Hover ==========================
export type MenuHoverEventHandler = (info: {
  key: string
  domEvent: MouseEvent
}) => void

// ======================== Selection ========================
export interface SelectInfo extends MenuInfo {
  selectedKeys: string[]
}

export type SelectEventHandler = (info: SelectInfo) => void

// ========================== Click ==========================
export type MenuClickEventHandler = (info: MenuInfo) => void

export interface MenuRef {
  /**
   * Focus active child if any, or the first child which is not disabled will be focused.
   * @param options
   */
  focus: (options?: FocusOptions) => void
  list: HTMLUListElement
  findItem: (params: { key: string }) => HTMLElement | null
}

// ======================== Component ========================
export type ComponentType = 'submenu' | 'item' | 'group' | 'divider'

export type Components = Partial<Record<ComponentType, any>>

export type PopupRender = (
  node: any,
  info: { item: SubMenuProps & { key?: any }, keys: string[] },
) => VueNode

export type SemanticName = 'list' | 'listTitle'
export type SubSemanticName = SemanticName | 'subItem' | 'subItemTitle'

// ========================== Props ==========================
export interface MenuItemProps extends Omit<MenuItemType, 'label' | 'key'> {
  /** @private Internal filled key. In Vapor child elements need it, as they cannot read their `key` */
  eventKey?: string

  /** @private Do not use. Private warning empty usage */
  warnKey?: boolean

  /** @deprecated No place to use this. Should remove */
  attribute?: Record<string, string>

  /** @private Origin item config from items prop */
  itemData?: ItemData

  onKeyDown?: (e: KeyboardEvent) => void
  onFocus?: (e: FocusEvent) => void
  role?: string
}

export interface SubMenuProps extends Omit<SubMenuType, 'key' | 'children' | 'label' | 'title'> {
  classes?: Partial<Record<SubSemanticName, string>>
  styles?: Partial<Record<SubSemanticName, CSSProperties>>
  title?: RenderNodeType
  /** Native `title` attribute for the submenu title element. */
  itemTitle?: string

  /** @private Used for rest popup. Do not use in your prod */
  internalPopupClose?: boolean

  /** @private Internal filled key. In Vapor child elements need it, as they cannot read their `key` */
  eventKey?: string

  /** @private Do not use. Private warning empty usage */
  warnKey?: boolean
}

export interface MenuItemGroupProps extends Omit<MenuItemGroupType, 'type' | 'children' | 'label'> {
  title?: RenderNodeType

  // children?: React.ReactNode;
  /**
   *
   * @private
   */
  eventKey?: string

  /**
   *  @private
   */
  warnKey?: boolean
}

export type DividerProps = Omit<MenuDividerType, 'type'>

export interface MenuProps {
  prefixCls?: string
  rootClass?: string
  classes?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
  items?: ItemType[]

  disabled?: boolean
  /** @private Disable auto overflow. Pls note the prop name may refactor since we do not final decided. */
  disabledOverflow?: boolean

  /** direction of menu */
  direction?: 'ltr' | 'rtl'

  // Mode
  mode?: MenuMode
  inlineCollapsed?: boolean

  // Open control
  defaultOpenKeys?: string[]
  openKeys?: string[]

  // Active control
  activeKey?: string
  defaultActiveFirst?: boolean

  // Selection
  selectable?: boolean
  multiple?: boolean

  defaultSelectedKeys?: string[]
  selectedKeys?: string[]

  onSelect?: SelectEventHandler
  onDeselect?: SelectEventHandler

  // Level
  inlineIndent?: number

  // Motion
  /** Menu motion define. Use `defaultMotions` if you need config motion of each mode */
  motion?: CSSMotionProps
  /** Default menu motion of each mode */
  defaultMotions?: Partial<{ [key in MenuMode | 'other']: CSSMotionProps }>

  // Popup
  subMenuOpenDelay?: number
  subMenuCloseDelay?: number
  forceSubMenuRender?: boolean
  triggerSubMenuAction?: TriggerSubMenuAction
  builtinPlacements?: BuiltinPlacements

  // Icon
  itemIcon?: RenderIconType
  expandIcon?: RenderIconType
  overflowedIndicator?: RenderNodeType

  /** @private Internal usage. Do not use in your production. */
  overflowedIndicatorPopupClassName?: string

  // >>>>> Function
  getPopupContainer?: (node: HTMLElement) => HTMLElement

  // >>>>> Events
  onClick?: MenuClickEventHandler
  onOpenChange?: (openKeys: string[]) => void

  // >>>>> Internal
  /***
     * @private Only used for `pro-layout`. Do not use in your prod directly
     * and we do not promise any compatibility for this.
     */
  _internalRenderMenuItem?: (
    originNode: any,
    menuItemProps: any,
    stateProps: {
      selected: boolean
    },
  ) => any
  /***
     * @private Only used for `pro-layout`. Do not use in your prod directly
     * and we do not promise any compatibility for this.
     */
  _internalRenderSubMenuItem?: (
    originNode: any,
    subMenuItemProps: any,
    stateProps: {
      selected: boolean
      open: boolean
      active: boolean
      disabled: boolean
    },
  ) => any

  /**
   * @private NEVER! EVER! USE IN PRODUCTION!!!
   * This is a hack API for `antd` to fix `findDOMNode` issue.
   * Not use it! Not accept any PR try to make it as normal API.
   * By zombieJ
   */
  _internalComponents?: Components

  popupRender?: PopupRender
  id?: string

  labelRender?: (item: ItemType) => any
  extraRender?: (item: ItemType) => any
  iconRender?: (item: ItemType) => any
}
