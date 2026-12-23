<script setup lang="ts">
import type { ItemData, MenuItemProps } from './interface'
import { clsx, isVueRenderable, warning } from '@v-c/util'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, mergeProps, toRaw, toRef, useAttrs } from 'vue'
import { useMenuId } from './context/IdContext'
import { useMenuContext } from './context/MenuContext'
import { useFullPath } from './context/PathContext'
import { usePrivateContext } from './context/PrivateContext'
import useActive from './hooks/useActive'
import useDirectionStyle from './hooks/useDirectionStyle'
import useIconInfo from './hooks/useIconInfo'
import LegacyMenuItem from './LegacyMenuItem.vue'
import { forwardSlots, readSlot } from './utils/slotUtil'
import { warnItemProp } from './utils/warnUtil'

/**
 * Real Menu Item component
 */
defineOptions({ name: 'InternalMenuItem', inheritAttrs: false })

const props = withDefaults(defineProps<MenuItemProps>(), {
  warnKey: undefined,
  disabled: undefined,
  itemIcon: undefined,
  extra: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

// The Virtual DOM renders again for every changed prop anyway. Tracking them as well would
// queue one more job per item each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

const attrs = useAttrs()
const renderNode = useRenderNode()

const eventKey = toRef(props, 'eventKey')

const domDataId = useMenuId(eventKey as any)

const menuContext = useMenuContext()
const privateContext = usePrivateContext()

let legacyMenuItem: any
function setItem(item: any) {
  legacyMenuItem = item
}

const mergedDisabled = computed(() => props.disabled ?? menuContext?.value?.disabled)

const connectedKeys = useFullPath(eventKey)

// ================================ Warn ================================
if (process.env.NODE_ENV !== 'production' && props.warnKey) {
  warning(false, 'MenuItem should not leave undefined `key`.')
}

// ============================= Info =============================
function getEventInfo(e: MouseEvent | KeyboardEvent) {
  // If itemData exists (items mode), use it; otherwise build from props (children mode)
  const itemData: ItemData = props.itemData || {
    key: eventKey.value || '',
    label: readSlot(slots.default),
    itemIcon: props.itemIcon,
    extra: props.extra,
    title: typeof attrs.title === 'string' ? attrs.title : undefined,
  }
  return {
    key: eventKey.value,
    keyPath: connectedKeys.value,
    item: legacyMenuItem,
    domEvent: e,
    itemData,
  }
}

// ============================ Active ============================
const ret = useActive(
  eventKey as any,
  mergedDisabled as any,
  props.onMouseEnter,
  props.onMouseLeave,
)
const active = ret.active

// ============================ Select ============================
const selected = computed(() => !!menuContext?.value?.selectedKeys?.includes?.(eventKey.value as any))

// ======================== DirectionStyle ========================
const directionStyle = useDirectionStyle(toRef(() => connectedKeys.value.length))

// ============================ Events ============================
function onInternalClick(e: MouseEvent) {
  if (mergedDisabled.value) {
    return
  }

  const info = getEventInfo(e)

  props.onClick?.(warnItemProp(info as any) as any)
  menuContext?.value?.onItemClick?.(info as any)
}

function onInternalKeyDown(e: KeyboardEvent) {
  props.onKeyDown?.(e)

  if (!mergedDisabled.value && e.which === KeyCode.ENTER) {
    const info = getEventInfo(e)

    // Legacy. Key will also trigger click event
    props.onClick?.(warnItemProp(info as any) as any)
    menuContext?.value?.onItemClick?.(info as any)
  }
}

/**
 * Used for accessibility. Helper will focus element without key board.
 * We should manually trigger an active
 */
function onInternalFocus(e: FocusEvent) {
  menuContext?.value?.onActive?.(eventKey.value as any)
  props.onFocus?.(e)
}

// ============================= Icon =============================
const getIconInfo = useIconInfo(rawProps, { isSelected: () => selected.value })

// ============================ Render ============================
function getItemProps() {
  const { role, disabled, itemIcon, ...restProps } = rawProps

  const isSelected = selected.value
  const { prefixCls, overflowDisabled, itemIcon: contextItemIcon } = menuContext?.value ?? {}
  const itemCls = `${prefixCls}-item`

  return mergeProps(
    {
      setItem,
      'iconInfo': getIconInfo(),
      'mergedIcon': isVueRenderable(itemIcon) ? itemIcon : contextItemIcon,
      'role': role === null ? 'none' : role || 'menuitem',
      'tabIndex': disabled ? null : -1,
      'data-menu-id': overflowDisabled && domDataId.value ? null : domDataId.value,
    },
    // The handlers that are called with an info object must not be listeners too:
    // `mergeProps` keeps both, so the user callback would fire twice.
    pickDefined({ ...restProps, ...attrs } as any, [
      'extra',
      'onClick',
      'onKeyDown',
      'onFocus',
      'onMouseEnter',
      'onMouseLeave',
      'class',
    ]),
    { onMouseenter: ret.onMouseEnter, onMouseleave: ret.onMouseLeave },
    role === 'option' ? { 'aria-selected': isSelected } : {},
    {
      'component': 'li',
      'aria-disabled': mergedDisabled.value,
      'style': [directionStyle.value, rawProps.style] as any,
      'className': clsx(
        itemCls,
        {
          [`${itemCls}-active`]: active.value,
          [`${itemCls}-selected`]: isSelected,
          [`${itemCls}-disabled`]: mergedDisabled.value,
        },
        rawProps.class,
      ),
      'onClick': onInternalClick,
      'onKeydown': onInternalKeyDown,
      'onFocus': onInternalFocus,
    },
  )
}

function renderMenuItem() {
  return privateContext._internalRenderMenuItem!(
    createNode(LegacyMenuItem, getItemProps, forwardSlots(slots)),
    props,
    { get selected() { return selected.value } },
  )
}
</script>

<template>
  <component :is="renderNode(renderMenuItem)" v-if="privateContext._internalRenderMenuItem" />
  <LegacyMenuItem v-else v-bind="getItemProps() as any">
    <slot />
  </LegacyMenuItem>
</template>
