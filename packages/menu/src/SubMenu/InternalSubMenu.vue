<script setup lang="ts">
import type { SubMenuState } from './interface'
import Overflow from '@v-c/overflow'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { mergeProps } from 'vue'
import useFreshNode from '../hooks/useFreshNode'
import Icon from '../Icon.vue'
import { forwardSlots } from '../utils/slotUtil'
import InlineSubMenuList from './InlineSubMenuList.vue'
import PopupSubMenuList from './PopupSubMenuList.vue'
import PopupTrigger from './PopupTrigger.vue'

/** The element of a sub menu, with its popup and its inline list. */
defineOptions({ name: 'InternalSubMenu', inheritAttrs: false })

const props = defineProps<{ state: SubMenuState }>()

const slots = defineSlots<{ default?: () => any }>()

const OverflowItem = Overflow.Item
const renderNode = useRenderNode()
const freshNode = useFreshNode()

function getPopupListProps() {
  const { popupId, triggerMode, getChildren, props: { classes, styles } } = props.state
  return {
    id: popupId,
    classes,
    styles,
    mode: triggerMode === 'horizontal' ? 'vertical' : triggerMode,
    getChildren,
  } as const
}

function renderPopup() {
  const { state } = props
  return state.popupRender!(createNode(PopupSubMenuList, getPopupListProps, forwardSlots(slots)), {
    item: state.props,
    get keys() { return state.keyPath },
  })
}
</script>

<template>
  <OverflowItem v-bind="mergeProps(state.getItemProps(), $attrs)">
    <PopupTrigger
      :mode="state.triggerMode"
      :prefix-cls="state.prefixCls"
      :visible="!state.props.internalPopupClose && state.open && state.mode !== 'inline'"
      :popup-class-name="state.props.popupClassName"
      :popup-offset="state.props.popupOffset"
      :popup-style="state.props.popupStyle"
      :disabled="state.disabled"
      :overflow-disabled="state.overflowDisabled"
      :on-visible-change="state.onPopupVisibleChange"
    >
      <template #default="{ bind, setRef }">
        <div :ref="setRef" v-bind="mergeProps(state.getTitleProps(), bind)">
          <component :is="renderNode(freshNode(state.props.title))" />
          <Icon :icon="state.mode !== 'horizontal' ? state.expandIcon : undefined" :props="state.getIconInfo()">
            <i :class="`${state.prefixCls}-arrow`" />
          </Icon>
        </div>
      </template>
      <template #popup>
        <component :is="renderNode(renderPopup)" v-if="state.popupRender" />
        <PopupSubMenuList v-else v-bind="getPopupListProps()">
          <slot />
        </PopupSubMenuList>
      </template>
    </PopupTrigger>

    <InlineSubMenuList
      v-if="!state.overflowDisabled"
      :id="state.popupId"
      :open="state.open"
      :key-path="state.keyPath"
      :get-children="state.getChildren"
    >
      <slot />
    </InlineSubMenuList>
  </OverflowItem>
</template>
