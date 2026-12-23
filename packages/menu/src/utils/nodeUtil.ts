import type { VueNode } from '@v-c/util/dist/type'
import type { Components, ItemType, MenuProps } from '../interface'
import { isVueRenderable } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import { h } from 'vue'
import Divider from '../Divider.vue'
import MenuItem from '../MenuItem.vue'
import MenuItemGroup from '../MenuItemGroup.vue'
import SubMenu from '../SubMenu/index.vue'
import { parseChildren } from './commonUtil'

type ItemRenders = Pick<MenuProps, 'labelRender' | 'extraRender' | 'iconRender'>

function getFirstNode(nodes: any) {
  return filterEmpty(Array.isArray(nodes) ? nodes : [nodes])
    .find((item: any) => item !== undefined && item !== null)
}

function renderContent(content: any) {
  return cloneFreshVNode(typeof content === 'function' ? content() : content)
}

function convertItemsToNodes(
  list: ItemType[],
  components: Required<Components>,
  prefixCls?: string,
  renders?: ItemRenders,
): VueNode[] {
  const {
    item: MergedMenuItem,
    group: MergedMenuItemGroup,
    submenu: MergedSubMenu,
    divider: MergedDivider,
  } = components

  return (list || [])
    .map((opt, index) => {
      if (opt && typeof opt === 'object') {
        const { children, key, type, ...restProps } = opt as any
        const mergedKey = key ?? `tmp-${index}`

        const icon = getFirstNode(renders?.iconRender?.(opt)) || restProps.icon
        const label = getFirstNode(renders?.labelRender?.(opt)) || restProps.label
        const extra = getFirstNode(renders?.extraRender?.(opt)) || restProps.extra

        // Unknown props of an item become attributes, which must not show the code of a function
        if (typeof restProps.label === 'function') {
          delete restProps.label
        }

        // MenuItemGroup & SubMenuItem
        if (children || type === 'group') {
          const renderChildren = () => convertItemsToNodes(children, components, prefixCls, renders)

          if (type === 'group') {
            // Group
            return h(MergedMenuItemGroup, { key: mergedKey, ...restProps, title: label, icon }, renderChildren)
          }

          // Sub Menu
          // `title` on the item config is the native tooltip text, while the
          // rendered title comes from `label` — keep them apart.
          const { title: itemTitle, ...subMenuRestProps } = restProps

          return h(MergedSubMenu, {
            key: mergedKey,
            ...subMenuRestProps,
            title: label,
            itemTitle: typeof itemTitle === 'string' ? itemTitle : undefined,
            icon,
          }, renderChildren)
        }

        // MenuItem & Divider
        if (type === 'divider') {
          return h(MergedDivider, { key: mergedKey, ...restProps })
        }

        return h(MergedMenuItem, {
          key: mergedKey,
          ...restProps,
          extra,
          icon,
          itemData: { ...(opt as any), itemIcon: icon ?? restProps.itemIcon, key: mergedKey },
        }, () => {
          return isVueRenderable(extra)
            ? [
                h('span', { class: `${prefixCls}-item-label` }, [renderContent(label)]),
                h('span', { class: `${prefixCls}-item-extra` }, [renderContent(extra)]),
              ]
            : [renderContent(label), false]
        })
      }

      return null
    })
    .filter(opt => opt) as VueNode[]
}

export function parseItems(
  children: VueNode | undefined,
  items: ItemType[] | undefined,
  keyPath: string[],
  components: Components,
  prefixCls?: string,
  renders?: ItemRenders,
) {
  let childNodes = children

  const mergedComponents: Required<Components> = {
    divider: Divider,
    item: MenuItem,
    group: MenuItemGroup,
    submenu: SubMenu,
    ...components,
  }

  if (items) {
    childNodes = convertItemsToNodes(items, mergedComponents, prefixCls, renders)
  }

  return parseChildren(childNodes, keyPath)
}
