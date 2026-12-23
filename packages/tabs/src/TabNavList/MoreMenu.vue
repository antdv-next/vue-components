<script setup lang="ts">
import type { EditableConfig, OperationNodeProps, Tab, TabsLocale } from '../interface'
import Menu from '@v-c/menu'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import { shallowRef } from 'vue'
import useFreshNode from '../hooks/useFreshNode'
import useStableTabs from '../hooks/useStableTabs'
import { getRemovable } from '../utils'

/** The menu with the tabs that do not fit. `popupRender` gets it, and may add attributes. */
defineOptions({ name: 'MoreMenu' })

const props = defineProps<{
  prefixCls: string
  popupId: string
  tabsId: string | null
  tabs: Tab[]
  selectedKey: string | null
  selectedItemId: string | null
  editable?: EditableConfig
  locale?: TabsLocale
  removeAriaLabel?: string
  classNames?: OperationNodeProps['classNames']
  styles?: OperationNodeProps['styles']
  onSelectTab: (key: string, e: MouseEvent | KeyboardEvent) => void
  onRemoveTab: (event: MouseEvent | KeyboardEvent, key: string) => void
}>()

const MenuItem = Menu.Item

const renderNode = useRenderNode()
const freshNode = useFreshNode()
const menuRef = shallowRef()

const getTabs = useStableTabs(() => props.tabs)
const getDefaultRemoveIcon = useStable(() => props.editable?.removeIcon)

function isRemovable({ closable, closeIcon, disabled }: Tab) {
  return getRemovable(closable, closeIcon, props.editable, disabled)
}

function getRemoveIcon({ closeIcon }: Tab) {
  if (isVueRenderable(closeIcon))
    return freshNode(closeIcon)
  const removeIcon = getDefaultRemoveIcon()
  return isVueRenderable(removeIcon) ? freshNode(removeIcon) : '×'
}

// The dropdown moves the focus into its overlay, and asks it for the list
defineExpose({
  focus: (options?: FocusOptions) => menuRef.value?.focus(options),
  findItem: (params: { key: string }) => menuRef.value?.findItem(params),
  get list(): HTMLElement | undefined {
    return menuRef.value?.list
  },
})
</script>

<template>
  <Menu
    ref="menuRef"
    :prefix-cls="`${prefixCls}-menu`"
    :id="popupId"
    :tab-index="-1"
    role="listbox"
    :aria-activedescendant="selectedItemId"
    :selected-keys="selectedKey ? [selectedKey] : undefined"
    :aria-label="locale?.dropdownAriaLabel !== undefined ? locale.dropdownAriaLabel : 'expanded dropdown'"
    @click="({ key, domEvent }) => onSelectTab(key, domEvent)"
  >
    <MenuItem
      v-for="tab in getTabs()"
      :key="tab.key"
      :event-key="tab.key"
      :id="`${popupId}-${tab.key}`"
      role="option"
      :aria-controls="tabsId && `${tabsId}-panel-${tab.key}`"
      :disabled="tab.disabled"
    >
      <span><component :is="renderNode(freshNode(tab.label))" /></span>
      <button
        v-if="isRemovable(tab)"
        type="button"
        :aria-label="removeAriaLabel || 'remove'"
        :tabindex="0"
        :class="clsx(`${prefixCls}-menu-item-remove`, classNames?.remove)"
        :style="styles?.remove"
        @click.stop="onRemoveTab($event, tab.key)"
      >
        <component :is="renderNode(getRemoveIcon(tab))" />
      </button>
    </MenuItem>
  </Menu>
</template>
