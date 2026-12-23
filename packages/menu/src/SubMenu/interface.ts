import type { MenuMode, PopupRender, RenderIconInfo, RenderIconType, SubMenuProps } from '../interface'

/** What the nodes of a sub menu show. Getters, so that each of them only updates for what it reads. */
export interface SubMenuState {
  props: SubMenuProps
  readonly prefixCls: string
  readonly mode: MenuMode
  readonly triggerMode: MenuMode
  readonly open: boolean
  readonly selected: boolean
  readonly active: boolean
  readonly disabled: boolean
  readonly overflowDisabled: boolean | undefined
  readonly popupId: string
  readonly keyPath: string[]
  readonly expandIcon: RenderIconType | undefined
  readonly popupRender: PopupRender | undefined
  getIconInfo: () => RenderIconInfo
  getItemProps: () => Record<string, any>
  getTitleProps: () => Record<string, any>
  getChildren?: () => any[]
  onPopupVisibleChange: (visible: boolean) => void
}
