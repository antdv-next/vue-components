<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { MenuInfo, MenuMode, MenuProps, SelectInfo } from './interface'
import Overflow from '@v-c/overflow'
import { classNames } from '@v-c/util'
import useId from '@v-c/util/dist/hooks/useId'
import isEqual from '@v-c/util/dist/isEqual'
import { createElementRef } from '@v-c/util/dist/vnode'
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, useAttrs, watch } from 'vue'
import { useIdContextProvide } from './context/IdContext'
import InheritableContextProvider from './context/InheritableContextProvider.vue'
import MeasureProvider from './context/MeasureProvider.vue'
import { useMenuContextProvider } from './context/MenuContext'
import { usePathUserContextProvider } from './context/PathContext'
import { usePrivateProvider } from './context/PrivateContext'
import useAccessibility, { getFocusableElements, refreshElements } from './hooks/useAccessibility'
import useKeyRecords, { OVERFLOW_KEY } from './hooks/useKeyRecords'
import useMenuNodes from './hooks/useMenuNodes'
import MenuItem from './MenuItem.vue'
import SubMenu from './SubMenu/index.vue'
import { warnItemProp } from './utils/warnUtil'

/**
 * Menu modify after refactor:
 * ## Add
 * - disabled
 *
 * ## Remove
 * - openTransitionName
 * - openAnimation
 * - onDestroy
 * - siderCollapsed: Seems antd do not use this prop (Need test in antd)
 * - collapsedWidth: Seems this logic should be handle by antd Layout.Sider
 */
defineOptions({ name: 'VcMenu', inheritAttrs: false })

const props = withDefaults(defineProps<MenuProps>(), {
  prefixCls: 'vc-menu',
  disabled: undefined,
  disabledOverflow: undefined,
  mode: 'vertical',
  inlineCollapsed: undefined,
  defaultActiveFirst: undefined,
  selectable: true,
  multiple: false,
  inlineIndent: 24,
  subMenuOpenDelay: 0.1,
  subMenuCloseDelay: 0.1,
  forceSubMenuRender: undefined,
  triggerSubMenuAction: 'hover',
  itemIcon: undefined,
  expandIcon: undefined,
  overflowedIndicator: '...',
})

const slots = defineSlots<{ default?: () => any }>()

const attrs = useAttrs()

// optimize for render
const EMPTY_LIST: string[] = []

const containerRef = shallowRef<HTMLUListElement>()
// Overflow renders the `<ul>`; resolve its instance to that element so
// focus / keyboard navigation can query it (rc-overflow forwards its ref).
const setContainerRef = createElementRef<HTMLUListElement>((element) => {
  containerRef.value = element ?? undefined
})
const mergedId = useId()
const uuid = props.id ?? `vc-menu-uuid-${mergedId}`

const isRtl = computed(() => props.direction === 'rtl')

// Provide uuid context
useIdContextProvide(shallowRef(uuid))

// ========================= Open =========================
const innerOpenKeys = ref(props.openKeys ?? props.defaultOpenKeys)
watch(
  () => props.openKeys,
  () => {
    innerOpenKeys.value = props.openKeys
  },
)
const mergedOpenKeys = computed({
  get() {
    if (props.openKeys) {
      return props.openKeys
    }
    return innerOpenKeys.value ?? EMPTY_LIST
  },
  set(value) {
    innerOpenKeys.value = value
  },
})

function triggerOpenKeys(keys: string[], forceFlush = false) {
  function doUpdate() {
    mergedOpenKeys.value = keys
    props.onOpenChange?.(keys)
  }

  if (forceFlush) {
    nextTick(doUpdate)
  }
  else {
    doUpdate()
  }
}

// >>>>> Cache & Reset open keys when inlineCollapsed changed
const inlineCacheOpenKeys = shallowRef(mergedOpenKeys.value)
const mountRef = shallowRef(false)

// ========================= Mode =========================
const mergedInlineCollapsed = computed(() =>
  (props.mode === 'inline' || props.mode === 'vertical') && !!props.inlineCollapsed,
)
const mergedMode = computed<MenuMode>(() => mergedInlineCollapsed.value ? 'vertical' : props.mode)
const isInlineMode = computed(() => mergedMode.value === 'inline')

const internalMode = shallowRef(mergedMode.value)
const internalInlineCollapsed = shallowRef(mergedInlineCollapsed.value)

watch(
  [mergedMode, mergedInlineCollapsed],
  () => {
    internalMode.value = mergedMode.value
    internalInlineCollapsed.value = mergedInlineCollapsed.value
    if (!mountRef.value) {
      return
    }

    // Synchronously update MergedOpenKeys
    if (isInlineMode.value) {
      mergedOpenKeys.value = inlineCacheOpenKeys.value
    }
    else {
      // Trigger open event in case its in control
      triggerOpenKeys(EMPTY_LIST)
    }
  },
)

// ====================== Responsive ======================
const lastVisibleIndex = shallowRef(0)
const responsive = computed(() => internalMode.value === 'horizontal' && !props.disabledOverflow)

function onVisibleChange(newLastIndex: number) {
  lastVisibleIndex.value = newLastIndex
}

// Cache
watch(mergedOpenKeys, () => {
  if (isInlineMode.value) {
    inlineCacheOpenKeys.value = mergedOpenKeys.value
  }
})

onMounted(() => {
  mountRef.value = true
})
onUnmounted(() => {
  mountRef.value = false
})

// ========================= Path =========================
const records = useKeyRecords()
const { registerPath, unregisterPath, refreshOverflowKeys, isSubPathKey, getKeyPath, getKeys, getSubPathKeys } = records

usePathUserContextProvider({ isSubPathKey })

// ======================== Items =========================
// The second root of the template measures the menu keys. Add `display: none` to avoid some
// developer miss use the Menu
function isOverflowed(index: number) {
  return responsive.value ? index > lastVisibleIndex.value : undefined
}

function isAllVisible(count: number) {
  return lastVisibleIndex.value >= count - 1 || !responsive.value
}

function getRestProps(count: number, omittedCount: number) {
  return {
    eventKey: OVERFLOW_KEY,
    title: props.overflowedIndicator ?? '...',
    disabled: isAllVisible(count),
    internalPopupClose: omittedCount === 0,
    popupClassName: props.overflowedIndicatorPopupClassName,
  }
}

const {
  childList,
  getData,
  getMeasureNodes,
  itemKey,
  renderRawItem,
  renderRawRest,
  hasChildren,
  ItemNode,
  registerChildPath = registerPath,
  unregisterChildPath = unregisterPath,
} = useMenuNodes(props, slots, records, { isOverflowed, getRestProps })

// ======================== Active ========================
const mergedActiveKey = shallowRef(props.activeKey)
watch(
  () => props.activeKey,
  () => {
    mergedActiveKey.value = props.activeKey
  },
)

function onActive(key: string) {
  mergedActiveKey.value = key
}
function onInactive() {
  mergedActiveKey.value = undefined
}

// ======================== Select ========================
// >>>>> Select keys
const innerSelectKeys = ref(props.selectedKeys ?? props.defaultSelectedKeys ?? EMPTY_LIST)
watch(
  () => props.selectedKeys,
  () => {
    innerSelectKeys.value = props.selectedKeys ?? EMPTY_LIST
  },
)
const mergedSelectKeys = computed(() => {
  const keys = innerSelectKeys.value
  if (Array.isArray(keys)) {
    return keys
  }

  if (keys === null || keys === undefined) {
    return EMPTY_LIST
  }

  return [keys]
})

// >>>>> Trigger select
function triggerSelection(info: MenuInfo) {
  if (props.selectable) {
    // Insert or Remove
    const { key: targetKey } = info
    const exist = mergedSelectKeys.value.includes(targetKey)
    let newSelectKeys: string[]

    if (props.multiple) {
      if (exist) {
        newSelectKeys = mergedSelectKeys.value.filter(key => key !== targetKey)
      }
      else {
        newSelectKeys = [...mergedSelectKeys.value, targetKey]
      }
    }
    else {
      newSelectKeys = [targetKey]
    }

    if (props.selectedKeys === undefined) {
      innerSelectKeys.value = newSelectKeys
    }

    // Trigger event
    const selectInfo: SelectInfo = {
      ...info,
      selectedKeys: newSelectKeys,
    }

    if (exist) {
      props.onDeselect?.(selectInfo)
    }
    else {
      props.onSelect?.(selectInfo)
    }
  }

  // Whatever selectable, always close it
  if (!props.multiple && mergedOpenKeys.value.length && internalMode.value !== 'inline') {
    triggerOpenKeys(EMPTY_LIST)
  }
}

// =========================  Open =========================
/**
 * Click for item. SubMenu do not have selection status
 */
function onInternalClick(info: MenuInfo) {
  props.onClick?.(warnItemProp(info))
  triggerSelection(info)
}

function onInternalOpenChange(key: string, open: boolean) {
  let newOpenKeys = mergedOpenKeys.value.filter(k => k !== key)

  if (open) {
    newOpenKeys.push(key)
  }
  else if (internalMode.value !== 'inline') {
    // We need find all related popup to close
    const subPathKeys = getSubPathKeys(key)
    newOpenKeys = newOpenKeys.filter(k => !subPathKeys.has(k))
  }

  if (!isEqual(mergedOpenKeys.value, newOpenKeys, true)) {
    triggerOpenKeys(newOpenKeys, true)
  }
}

// ==================== Accessibility =====================
function triggerAccessibilityOpen(key: string, open?: boolean) {
  const nextOpen = open ?? !mergedOpenKeys.value.includes(key)

  onInternalOpenChange(key, nextOpen)
}

function triggerAccessibilityClose() {
  if (mergedOpenKeys.value.length) {
    triggerOpenKeys(EMPTY_LIST, true)
  }
}

const onInternalKeyDown = useAccessibility(
  internalMode,
  mergedActiveKey as any,
  isRtl,
  uuid,

  containerRef as any,
  getKeys,
  getKeyPath,

  onActive,
  triggerAccessibilityOpen,
  triggerAccessibilityClose,

  (...args) => {
    (attrs as any).onKeydown?.(...args)
  },
)

// ======================== Effect ========================
watch(
  [() => props.activeKey, childList],
  () => {
    if (props.activeKey !== undefined) {
      mergedActiveKey.value = props.activeKey
    }
    else if (props.defaultActiveFirst && childList.value[0]) {
      mergedActiveKey.value = childList.value[0].key
    }
  },
  { immediate: true },
)

watch(
  [lastVisibleIndex, () => isAllVisible(childList.value.length), childList],
  () => {
    refreshOverflowKeys(
      isAllVisible(childList.value.length)
        ? EMPTY_LIST
        : childList.value.slice(lastVisibleIndex.value + 1).map(child => child.key as string),
    )
  },
  { immediate: true },
)

// ======================= Context ========================
usePrivateProvider(props)

useMenuContextProvider(computed(() => ({
  prefixCls: props.prefixCls,
  rootClass: props.rootClass,
  classes: props.classes,
  styles: props.styles,
  mode: internalMode.value,
  // Getters: items read these per key, so hovering or selecting must not
  // replace the whole context and re-render every item.
  get openKeys() {
    return mergedOpenKeys.value
  },
  rtl: isRtl.value,

  // Disabled
  disabled: props.disabled,

  // Motion
  motion: props.motion,
  defaultMotions: props.defaultMotions,

  // Active
  get activeKey() {
    return mergedActiveKey.value!
  },
  onActive,
  onInactive,

  // Selection
  get selectedKeys() {
    return mergedSelectKeys.value
  },

  // Level
  inlineIndent: props.inlineIndent || 24,

  // Popup
  subMenuOpenDelay: props.subMenuOpenDelay || 0.1,
  subMenuCloseDelay: props.subMenuCloseDelay || 0.1,
  forceSubMenuRender: props.forceSubMenuRender,
  builtinPlacements: props.builtinPlacements,
  triggerSubMenuAction: props.triggerSubMenuAction || 'hover',
  getPopupContainer: props.getPopupContainer!,

  // Icon
  itemIcon: props.itemIcon,
  expandIcon: props.expandIcon,

  // Events
  onItemClick: onInternalClick,
  onOpenChange: onInternalOpenChange,
  popupRender: props.popupRender,

  // Keyboard
  onInternalKeyDown,
})))

defineExpose({
  list: containerRef,
  focus: (options?: FocusOptions) => {
    const keys = getKeys()
    const { elements, key2element, element2key } = refreshElements(keys, uuid)

    const focusableElements = getFocusableElements(containerRef.value!, elements)

    let shouldFocusKey: string | undefined
    if (mergedActiveKey.value && keys.includes(mergedActiveKey.value)) {
      shouldFocusKey = mergedActiveKey.value
    }
    else {
      shouldFocusKey = focusableElements[0]
        ? element2key.get(focusableElements[0])
        : childList.value.find(node => !node.props.disabled)?.key
    }

    if (shouldFocusKey) {
      key2element.get(shouldFocusKey)?.focus?.(options)
    }
  },
  findItem: ({ key: itemKey }: { key: string }) => {
    const { key2element } = refreshElements(getKeys(), uuid)
    return key2element.get(itemKey) || null
  },
})
</script>

<template>
  <Overflow
    :ref="setContainerRef"
    :prefix-cls="`${prefixCls}-overflow`"
    component="ul"
    :item-component="MenuItem"
    :class="classNames(
      prefixCls,
      `${prefixCls}-root`,
      `${prefixCls}-${internalMode}`,
      $attrs.class as any,
      {
        [`${prefixCls}-inline-collapsed`]: internalInlineCollapsed,
        [`${prefixCls}-rtl`]: isRtl,
      },
      rootClass,
    )"
    :style="$attrs.style as CSSProperties"
    :data="getData()"
    :item-key="itemKey"
    :dir="direction"
    role="menu"
    :tabindex="$attrs.tabindex ?? 0"
    :render-raw-item="renderRawItem"
    :render-raw-rest="renderRawRest"
    :max-count="responsive && !hasChildren?.() ? Overflow.RESPONSIVE : Overflow.INVALIDATE"
    ssr="full"
    :data-menu-list="true"
    :on-visible-change="onVisibleChange"
    @keydown="onInternalKeyDown"
  >
    <template v-if="ItemNode" #rawItem="{ item, index }">
      <InheritableContextProvider v-if="responsive" :overflow-disabled="isOverflowed(index)">
        <ItemNode :item="item.props" :event-key="item.key" />
      </InheritableContextProvider>
      <ItemNode v-else :item="item.props" :event-key="item.key" />
    </template>
    <template v-if="ItemNode" #rawRest="{ omittedItems }">
      <SubMenu v-bind="getRestProps(childList.length, omittedItems.length)">
        <ItemNode v-for="node in omittedItems" :key="node.key" :item="node.props" :event-key="node.key" />
      </SubMenu>
    </template>
    <template v-if="hasChildren?.()" #default>
      <slot />
    </template>
  </Overflow>

  <div style="display: none" aria-hidden="true">
    <MeasureProvider
      :register-path="registerChildPath"
      :unregister-path="unregisterChildPath"
      :nodes="getMeasureNodes?.()"
    >
      <slot v-if="hasChildren?.()" />
    </MeasureProvider>
  </div>
</template>
