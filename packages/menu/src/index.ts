import type {
  MenuClickEventHandler,
  MenuDividerType,
  MenuInfo,
  MenuItemGroupProps,
  MenuItemGroupType,
  MenuItemProps,
  MenuItemType,
  MenuProps,
  MenuRef,
  RenderIconInfo,
  SelectEventHandler,
  SelectInfo,
  SubMenuProps,
  SubMenuType,
} from './interface'
import { useFullPath } from './context/PathContext'
import Divider from './Divider.vue'
import Menu from './Menu.vue'
import MenuItem from './MenuItem.vue'
import MenuItemGroup from './MenuItemGroup.vue'
import SubMenu from './SubMenu/index.vue'

export {
  Divider,
  MenuItem as Item,
  MenuItemGroup as ItemGroup,
  MenuItem,
  MenuItemGroup,
  SubMenu,
  /** @private Only used for antd internal. Do not use in your production. */
  useFullPath,
}

export type {
  MenuClickEventHandler,
  MenuDividerType,
  MenuInfo,
  MenuItemGroupProps,
  MenuItemGroupType,
  MenuItemProps,
  MenuItemType,
  MenuProps,
  MenuRef,
  RenderIconInfo,
  SelectEventHandler,
  SelectInfo,
  SubMenuProps,
  SubMenuType,
}

type MenuType = typeof Menu & {
  Item: typeof MenuItem
  SubMenu: typeof SubMenu
  ItemGroup: typeof MenuItemGroup
  Divider: typeof Divider
}

const ExportMenu = Menu as MenuType

ExportMenu.Item = MenuItem
ExportMenu.SubMenu = SubMenu
ExportMenu.ItemGroup = MenuItemGroup
ExportMenu.Divider = Divider

export default ExportMenu
