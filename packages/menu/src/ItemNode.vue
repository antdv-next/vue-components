<script setup lang="ts">
import { isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, shallowRef } from 'vue'
import { useItemsContext } from './context/ItemsContext'
import Divider from './Divider.vue'
import useFreshNode from './hooks/useFreshNode'
import MenuItem from './MenuItem.vue'
import MenuItemGroup from './MenuItemGroup.vue'
import SubMenu from './SubMenu/index.vue'
import { getItemNodes } from './utils/itemUtil'

/** One of the `items` in Vapor, where they are components instead of vnodes. */
defineOptions({ name: 'MenuItemNode', inheritAttrs: false })

const props = defineProps<{
  item: any
  eventKey: string
}>()

const context = useItemsContext()
const renderNode = useRenderNode()
const freshNode = useFreshNode()

const kind = computed(() => {
  const { type, children } = props.item
  if (type === 'group')
    return 'group'
  if (children)
    return 'submenu'
  return type === 'divider' ? 'divider' : 'item'
})

const components = computed(() => ({
  divider: Divider,
  item: MenuItem,
  group: MenuItemGroup,
  submenu: SubMenu,
  ...context._internalComponents,
}))

// ============================ Contents ============================
function getFirstNode(nodes: any) {
  const list = [nodes].flat(Number.POSITIVE_INFINITY)
  return list.find(item => item !== undefined && item !== null && typeof item !== 'boolean')
}

// So that a node stays when the item is replaced by one with the same content
const label = computed(() => props.item.label)
const icon = computed(() => props.item.icon)
const extra = computed(() => props.item.extra)

const callNode = (node: any) => typeof node === 'function' ? node() : freshNode(node)

const renderLabel = () => getFirstNode(context.labelRender?.(props.item)) || callNode(label.value)
const renderIcon = () => getFirstNode(context.iconRender?.(props.item)) || callNode(icon.value)

// Called once by `hasExtra`: a function would create its content for the check, and again to show it
const extraNode = shallowRef<any>()
function hasExtra() {
  let shown = false
  extraNode.value = renderNode(() => {
    const node = getFirstNode(context.extraRender?.(props.item)) || callNode(extra.value)
    shown = isVueRenderable(node)
    return node
  })
  return shown
}

// ============================= Props ==============================
function getRestProps() {
  const { children, key, type, label, icon, ...restProps } = props.item
  return restProps
}

// The default components do not show the icon, and would make an attribute of it
const defaultComponents: any[] = [MenuItem, MenuItemGroup, SubMenu]
function getIconProps() {
  if (defaultComponents.includes(components.value[kind.value]))
    return {}
  return { icon: context.iconRender ? renderIcon : props.item.icon }
}

function getItemProps() {
  const { item, eventKey } = props
  return {
    ...getRestProps(),
    ...getIconProps(),
    eventKey,
    itemData: { ...item, itemIcon: item.icon ?? item.itemIcon, key: eventKey },
  }
}

function getSubMenuProps() {
  // `title` on the item config is the native tooltip text, while the
  // rendered title comes from `label` — keep them apart.
  const { title, ...restProps } = getRestProps()
  return {
    ...restProps,
    ...getIconProps(),
    eventKey: props.eventKey,
    title: context.labelRender ? renderLabel : label.value,
    itemTitle: typeof title === 'string' ? title : undefined,
  }
}

function getGroupProps() {
  return {
    ...getRestProps(),
    ...getIconProps(),
    eventKey: props.eventKey,
    title: context.labelRender ? renderLabel : label.value,
  }
}
</script>

<template>
  <component :is="components.group" v-if="kind === 'group'" v-bind="getGroupProps()">
    <MenuItemNode v-for="node in getItemNodes(item.children)" :key="node.key" :item="node.props" :event-key="node.key" />
  </component>
  <component :is="components.submenu" v-else-if="kind === 'submenu'" v-bind="getSubMenuProps()">
    <MenuItemNode v-for="node in getItemNodes(item.children)" :key="node.key" :item="node.props" :event-key="node.key" />
  </component>
  <component :is="components.divider" v-else-if="kind === 'divider'" v-bind="getRestProps()" />
  <component :is="components.item" v-else v-bind="getItemProps()">
    <template v-if="hasExtra()">
      <span :class="`${context.prefixCls}-item-label`"><component :is="renderNode(renderLabel)" /></span>
      <span :class="`${context.prefixCls}-item-extra`"><component :is="extraNode" /></span>
    </template>
    <component :is="renderNode(renderLabel)" v-else />
  </component>
</template>
