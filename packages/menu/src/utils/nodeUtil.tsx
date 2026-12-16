import type { VueNode } from '@v-c/util/dist/type'
import type { Components, ItemType } from '../interface'
import { isVueRenderable } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import Divider from '../Divider'
import MenuItem from '../MenuItem'
import MenuItemGroup from '../MenuItemGroup'
import SubMenu from '../SubMenu'
import { parseChildren } from './commonUtil'

function convertItemsToNodes(
  list: ItemType[],
  components: Required<Components>,
  prefixCls?: string,
  slots?: {
    labelRender?: (item: ItemType) => any
    extraRender?: (item: ItemType) => any
    iconRender?: (item: ItemType) => any
  },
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
        let label
        let extra
        let icon
        const _labelRender = slots?.labelRender ? slots.labelRender(opt) : null
        const _extraRender = slots?.extraRender ? slots.extraRender(opt) : null
        const _iconRender = slots?.iconRender ? slots.iconRender(opt) : null
        const labelArr = filterEmpty(Array.isArray(_labelRender) ? _labelRender : [_labelRender]).filter(item => item !== undefined && item !== null)
        const extraArr = filterEmpty(Array.isArray(_extraRender) ? _extraRender : [_extraRender]).filter(item => item !== undefined && item !== null)
        const iconArr = filterEmpty(Array.isArray(_iconRender) ? _iconRender : [_iconRender]).filter(item => item !== undefined && item !== null)
        // Icon
        if (iconArr.length) {
          icon = iconArr?.[0]
        }
        if (labelArr.length) {
          label = labelArr?.[0]
        }
        if (extraArr.length) {
          extra = extraArr?.[0]
        }
        if (!label) {
          label = (opt as any).label
        }
        if (!extra) {
          extra = (opt as any).extra
        }
        if (!icon) {
          icon = (opt as any).icon
        }

        // MenuItemGroup & SubMenuItem
        if (children || type === 'group') {
          if (type === 'group') {
            // Group
            return (
              <MergedMenuItemGroup key={mergedKey} {...restProps} title={label} icon={icon}>
                {convertItemsToNodes(children, components, prefixCls, slots)}
              </MergedMenuItemGroup>
            )
          }

          // Sub Menu
          // `title` on the item config is the native tooltip text, while the
          // rendered title comes from `label` — keep them apart.
          const { title: itemTitle, ...subMenuRestProps } = restProps

          return (
            <MergedSubMenu
              key={mergedKey}
              {...subMenuRestProps}
              title={label}
              itemTitle={typeof itemTitle === 'string' ? itemTitle : undefined}
              icon={icon}
            >
              {convertItemsToNodes(children, components, prefixCls, slots)}
            </MergedSubMenu>
          )
        }

        // MenuItem & Divider
        if (type === 'divider') {
          return <MergedDivider key={mergedKey} {...restProps} />
        }

        const hasExtra = isVueRenderable(extra)
        return (
          <MergedMenuItem
            key={mergedKey}
            {...restProps}
            extra={extra}
            icon={icon}
            itemData={{ ...(opt as any), itemIcon: icon ?? restProps?.itemIcon, key: mergedKey }}
          >
            {hasExtra
              ? <span class={`${prefixCls}-item-label`}>{cloneFreshVNode(label)}</span>
              : cloneFreshVNode(label)}
            {hasExtra && (
              <span class={`${prefixCls}-item-extra`}>{cloneFreshVNode(extra)}</span>
            )}
          </MergedMenuItem>
        )
      }

      return null
    })
    .filter(opt => opt)
}

export function parseItems(
  children: VueNode | undefined,
  items: ItemType[] | undefined,
  keyPath: string[],
  components: Components,
  prefixCls?: string,
  slots?: {
    labelRender?: (item: ItemType) => any
    extraRender?: (item: ItemType) => any
    iconRender?: (item: ItemType) => any
  },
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
    childNodes = convertItemsToNodes(items, mergedComponents, prefixCls, slots)
  }

  return parseChildren(childNodes, keyPath)
}
