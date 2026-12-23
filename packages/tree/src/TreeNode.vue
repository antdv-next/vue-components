<script setup lang="ts">
import type { TreeNodeProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import { getId } from '@v-c/util/dist/hooks/useId'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, inject, ref, toRaw, useAttrs, watchEffect } from 'vue'
import { TreeContextKey, UnstableContextKey } from './contextTypes'
import useNodeContent from './hooks/useNodeContent'
import Indent from './Indent.vue'
import { convertNodePropsToEventData, isLeafNode } from './utils/dataUtil'
import getEntity from './utils/keyUtil'

defineOptions({ name: 'TreeNode', inheritAttrs: false, isTreeNode: true })

const props = withDefaults(defineProps<TreeNodeProps>(), {
  expanded: undefined,
  selected: undefined,
  checked: undefined,
  loaded: undefined,
  loading: undefined,
  halfChecked: undefined,
  title: undefined,
  dragOver: undefined,
  dragOverGapTop: undefined,
  dragOverGapBottom: undefined,
  active: undefined,
  isLeaf: undefined,
  checkable: undefined,
  selectable: undefined,
  disabled: undefined,
  disableCheckbox: undefined,
  icon: undefined,
  switcherIcon: undefined,
  children: undefined,
})

const ICON_OPEN = 'open'
const ICON_CLOSE = 'close'
const defaultTitle = '---'

const attrs = useAttrs()
const context = inject(TreeContextKey, null as any)
const unstableContext = inject(UnstableContextKey, {} as any)

const renderNode = useRenderNode()
const { renderContent, renderShared, renderTitle, hasSwitcher, getSwitcher } = useNodeContent(props, context)

// Only what runs a function of the user, or is read many times per render, is a computed:
// there is a node for every row.

const dragNodeHighlight = ref(false)

const isDisabled = computed(() => {
  return !!(context.disabled || props.disabled || unstableContext.nodeDisabled?.(props.data))
})

function isCheckable() {
  if (!context.checkable || props.checkable === false)
    return false
  return context.checkable
}

function isSelectable() {
  if (typeof props.selectable === 'boolean')
    return props.selectable
  return context.selectable
}

const memoizedIsLeaf = computed(() => {
  const { children } = getEntity(context.keyEntities, props.eventKey!) || {}
  const hasChildren = Boolean((children || []).length)
  return isLeafNode(props.isLeaf, context.loadData, hasChildren, props.loaded)
})

watchEffect(() => {
  if (props.loading)
    return
  if (typeof context.loadData === 'function' && props.expanded && !memoizedIsLeaf.value && !props.loaded) {
    context.onNodeLoad(convertNodePropsToEventData(props))
  }
})

function getNodeState() {
  if (memoizedIsLeaf.value)
    return null
  return props.expanded ? ICON_OPEN : ICON_CLOSE
}

function onSelect(e: MouseEvent) {
  if (isDisabled.value)
    return
  context.onNodeSelect(e, convertNodePropsToEventData(props))
}

function onCheck(e: MouseEvent) {
  if (isDisabled.value)
    return
  if (!isCheckable() || props.disableCheckbox)
    return
  context.onNodeCheck(e, convertNodePropsToEventData(props), !props.checked)
}

function onSelectorClick(e: MouseEvent) {
  context.onNodeClick(e, convertNodePropsToEventData(props))
  if (isSelectable())
    onSelect(e)
  else onCheck(e)
}

function onSelectorDoubleClick(e: MouseEvent) {
  context.onNodeDoubleClick(e, convertNodePropsToEventData(props))
}

function onMouseEnter(e: MouseEvent) {
  context.onNodeMouseEnter(e, convertNodePropsToEventData(props))
}

function onMouseLeave(e: MouseEvent) {
  context.onNodeMouseLeave(e, convertNodePropsToEventData(props))
}

function onContextMenu(e: MouseEvent) {
  context.onNodeContextMenu(e, convertNodePropsToEventData(props))
}

const isDraggable = computed(() => {
  return !!(context.draggable && (!context.draggable.nodeDraggable || context.draggable.nodeDraggable(props.data)))
})

function onDragStart(e: DragEvent) {
  if (isDisabled.value || !isDraggable.value)
    return
  e.stopPropagation()
  dragNodeHighlight.value = true
  try {
    e.dataTransfer?.setData('text/plain', '')
  }
  catch {}
  context.onNodeDragStart(e, props)
}

function onDragEnter(e: DragEvent) {
  if (!isDraggable.value)
    return
  e.preventDefault()
  e.stopPropagation()
  context.onNodeDragEnter(e, props)
}

function onDragOver(e: DragEvent) {
  if (!isDraggable.value)
    return
  e.preventDefault()
  e.stopPropagation()
  context.onNodeDragOver(e, props)
}

function onDragLeave(e: DragEvent) {
  if (!isDraggable.value)
    return
  e.stopPropagation()
  context.onNodeDragLeave(e, props)
}

function onDragEnd(e: DragEvent) {
  if (!isDraggable.value)
    return
  e.stopPropagation()
  dragNodeHighlight.value = false
  context.onNodeDragEnd(e, props)
}

function onDrop(e: DragEvent) {
  if (!isDraggable.value)
    return
  e.preventDefault()
  e.stopPropagation()
  dragNodeHighlight.value = false
  context.onNodeDrop(e, props)
}

function onExpand(e: MouseEvent) {
  if (memoizedIsLeaf.value || props.loading)
    return
  context.onNodeExpand(e, convertNodePropsToEventData(props))
}

// ======================= Switcher =======================
function getSwitcherClass() {
  const switcherCls = `${context.prefixCls}-switcher`
  const stateCls = memoizedIsLeaf.value
    ? `${switcherCls}-noop`
    : `${switcherCls}_${props.expanded ? ICON_OPEN : ICON_CLOSE}`
  return clsx(switcherCls, stateCls, context.classNames?.itemSwitcher)
}

// ======================= Checkbox =======================
function getCheckboxClass() {
  const { checked, halfChecked, disableCheckbox } = props
  const checkboxCls = `${context.prefixCls}-checkbox`
  return clsx(checkboxCls, {
    [`${checkboxCls}-checked`]: checked,
    [`${checkboxCls}-indeterminate`]: !checked && halfChecked,
    [`${checkboxCls}-disabled`]: isDisabled.value || disableCheckbox,
  })
}

function getCheckboxContent() {
  const checkable = isCheckable()
  return typeof checkable !== 'boolean' ? checkable : null
}

// ========================= Icon =========================
function getCurrentIcon() {
  return isVueRenderable(props.icon) ? props.icon : context.icon
}

function hasCustomIcon() {
  return context.showIcon && isVueRenderable(getCurrentIcon())
}

function renderIcon() {
  return isVueRenderable(props.icon) ? renderContent(props.icon, props) : renderShared(context.icon, props)
}

function getIconClass(type: string) {
  return clsx(context.classNames?.itemIcon, `${context.prefixCls}-iconEle`, `${context.prefixCls}-icon__${type}`)
}

function getDefaultIconClass() {
  const className = getIconClass(getNodeState() || 'docu')
  return props.loading ? `${className} ${context.prefixCls}-icon_loading` : className
}

// ======================== Title =========================
function getTitle() {
  return props.title ?? defaultTitle
}

function isTextTitle() {
  const title = getTitle()
  return !context.titleRender && (typeof title === 'string' || typeof title === 'number')
}

function getTitleClass() {
  return clsx(`${context.prefixCls}-title`, context.classNames?.itemTitle)
}

// ==================== Drop indicator ====================
function hasDropIndicator() {
  const rootDraggable = Boolean(context.draggable)
  if (!(!props.disabled && rootDraggable && context.dragOverNodeKey === props.eventKey))
    return false
  return context.dropPosition !== null && context.dropLevelOffset !== null && context.indent !== null
}

function renderDropIndicator() {
  return renderNode(context.dropIndicatorRender, {
    dropPosition: context.dropPosition,
    dropLevelOffset: context.dropLevelOffset,
    indent: context.indent,
    prefixCls: context.prefixCls,
    direction: context.direction,
  })
}

// ======================= Selector =======================
function getSelectorClass() {
  const wrapClass = `${context.prefixCls}-node-content-wrapper`
  return clsx(wrapClass, `${wrapClass}-${getNodeState() || 'normal'}`, {
    [`${context.prefixCls}-node-selected`]:
      !isDisabled.value && (props.selected || dragNodeHighlight.value),
  })
}

// ========================= Node =========================
function getNodeId() {
  return getId(props.treeId || '', `${props.eventKey!}`)
}

function getLevel() {
  return (getEntity(context.keyEntities, props.eventKey!) || {}).level || 0
}

function isFilterNode() {
  if (!context.filterTreeNode)
    return false
  // The function may read state that is not reactive. The tree passes a new handler to have it run again.
  void props.onMouseMove
  return !!context.filterTreeNode(convertNodePropsToEventData(toRaw(props)))
}

function getNodeClass() {
  const nodeCls = `${context.prefixCls}-treenode`
  const disabled = isDisabled.value
  return clsx(props.className, nodeCls, context.classNames?.item, {
    [`${nodeCls}-disabled`]: disabled,
    // If not checkable and selectable is false, show unselectable class for antd to style
    [`${nodeCls}-unselectable`]: !context.checkable && !isSelectable(),
    [`${nodeCls}-switcher-${props.expanded ? 'open' : 'close'}`]: !memoizedIsLeaf.value,
    [`${nodeCls}-checkbox-checked`]: props.checked,
    [`${nodeCls}-checkbox-indeterminate`]: props.halfChecked,
    [`${nodeCls}-selected`]: props.selected,
    [`${nodeCls}-loading`]: props.loading,
    [`${nodeCls}-active`]: props.active,
    [`${nodeCls}-leaf-last`]: props.isEnd?.[props.isEnd.length - 1],
    [`${nodeCls}-draggable`]: isDraggable.value,
    'dragging': context.draggingNodeKey === props.eventKey,
    'drop-target': context.dropTargetKey === props.eventKey,
    'drop-container': context.dropContainerKey === props.eventKey,
    'drag-over': !disabled && props.dragOver,
    'drag-over-gap-top': !disabled && props.dragOverGapTop,
    'drag-over-gap-bottom': !disabled && props.dragOverGapBottom,
    'filter-node': isFilterNode(),
    [`${nodeCls}-leaf`]: memoizedIsLeaf.value,
  })
}

// Not a computed: Vue only tracks the `attrs` that are there to be read, so it would miss the first one
const getDataOrAriaAttributeProps = () => pickAttrs(attrs, { aria: true, data: true })
</script>

<template>
  <div
    role="treeitem"
    :id="getNodeId()"
    :aria-expanded="memoizedIsLeaf ? undefined : expanded"
    :aria-selected="isSelectable() && !isDisabled ? selected : undefined"
    :aria-checked="isCheckable() && !isDisabled ? (halfChecked ? 'mixed' : checked) : undefined"
    :aria-disabled="isDisabled"
    :class="getNodeClass()"
    :style="[style, context.styles?.item]"
    :draggable="!isDisabled && isDraggable"
    @dragstart="onDragStart"
    @dragenter="onDragEnter"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
    @dragend="onDragEnd"
    @mousemove="onMouseMove?.($event)"
    v-bind="getDataOrAriaAttributeProps()"
  >
    <Indent :prefix-cls="context.prefixCls" :level="getLevel()" :is-start="isStart" :is-end="isEnd" />
    <span v-if="context.draggable?.icon" :class="`${context.prefixCls}-draggable-icon`">
      <component :is="renderShared(context.draggable.icon)" />
    </span>
    <span
      v-if="hasSwitcher(memoizedIsLeaf)"
      :class="getSwitcherClass()"
      :style="context.styles?.itemSwitcher"
      @click="onExpand"
    >
      <component :is="getSwitcher()" />
    </span>
    <span
      v-if="isCheckable()"
      :class="getCheckboxClass()"
      role="checkbox"
      :aria-checked="halfChecked ? 'mixed' : checked"
      :aria-disabled="isDisabled || disableCheckbox"
      :aria-labelledby="getNodeId()"
      @click="onCheck"
    >
      <component :is="renderShared(getCheckboxContent())" />
    </span>
    <span
      :title="typeof getTitle() === 'string' ? getTitle() as string : ''"
      :class="getSelectorClass()"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
      @contextmenu="onContextMenu"
      @click="onSelectorClick"
      @dblclick="onSelectorDoubleClick"
    >
      <span v-if="hasCustomIcon()" :class="getIconClass('customize')" :style="context.styles?.itemIcon">
        <component :is="renderIcon()" />
      </span>
      <span
        v-else-if="context.showIcon || (context.loadData && loading)"
        :class="getDefaultIconClass()"
        :style="context.styles?.itemIcon"
      />
      <span v-if="isTextTitle()" :class="getTitleClass()" :style="context.styles?.itemTitle">{{ getTitle() }}</span>
      <span v-else :class="getTitleClass()" :style="context.styles?.itemTitle">
        <component :is="renderTitle(getTitle())" />
      </span>
      <component :is="renderDropIndicator()" v-if="hasDropIndicator()" />
    </span>
  </div>
</template>
