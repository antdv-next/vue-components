<script setup lang="ts">
import type { ListRef } from '@v-c/virtual-list'
import type { CSSProperties } from 'vue'
import type { TreeContextProps } from './contextTypes'
import type { FlattenNode, Key, NodeListProps, NodeListRef, SwitcherIconRender } from './interface'
import useId, { getId } from '@v-c/util/dist/hooks/useId'
import VirtualList from '@v-c/virtual-list'
import { computed, inject, ref, shallowRef, watch } from 'vue'
import { TreeContextKey } from './contextTypes'
import MotionTreeNode from './MotionTreeNode.vue'
import TreeNode from './TreeNode.vue'
import { getKey, getTreeNodeProps } from './utils/dataUtil'
import { findExpandedKeys, getExpandRange } from './utils/diffUtil'
import { MOTION_KEY, MotionFlattenData } from './utils/motionUtil'

defineOptions({ name: 'NodeList', inheritAttrs: false })

const props = withDefaults(defineProps<NodeListProps>(), {
  focusable: undefined,
  selectable: undefined,
  checkable: undefined,
  disabled: undefined,
  dragging: undefined,
  virtual: undefined,
})

const HIDDEN_STYLE: CSSProperties = {
  position: 'absolute',
  pointerEvents: 'none',
  visibility: 'hidden',
  height: 0,
  overflow: 'hidden',
  border: 0,
  padding: 0,
}

function itemKey(item: FlattenNode) {
  const { key, pos } = item
  return String(getKey(key, pos))
}

function getMinimumRangeTransitionRange(
  list: FlattenNode[],
  virtual: boolean | undefined,
  height: number | undefined,
  itemHeight: number | undefined,
) {
  if (virtual === false || !height || !itemHeight) {
    return list
  }

  return list.slice(0, Math.ceil(height / itemHeight) + 1)
}

const treeId = useId()
const listRef = ref<ListRef>()
const indentMeasurerRef = ref<HTMLDivElement>()

const treeNodeRequiredProps = computed(() => ({
  expandedKeys: props.expandedKeys || [],
  selectedKeys: props.selectedKeys || [],
  loadedKeys: props.loadedKeys || [],
  loadingKeys: props.loadingKeys || [],
  checkedKeys: props.checkedKeys || [],
  halfCheckedKeys: props.halfCheckedKeys || [],
  dragOverNodeKey: props.dragOverNodeKey,
  dropPosition: props.dropPosition,
  keyEntities: props.keyEntities,
}))

defineExpose<NodeListRef>({
  scrollTo: (scroll) => {
    listRef.value?.scrollTo(scroll)
  },
  getIndentWidth: () => indentMeasurerRef.value?.offsetWidth || 0,
})

const context = inject<TreeContextProps | null>(TreeContextKey, null)

// Shared by all nodes, so that a node whose state did not change keeps equal props
function onNodeMouseMove() {
  props.onActiveChange?.(null)
}

// The nodes call these in their render, and they may read state that is not reactive
function hasRenderCallback(nodeData?: any) {
  const switcherIcon = nodeData?.switcherIcon || context?.switcherIcon
  return !!context?.filterTreeNode || (typeof switcherIcon === 'function' && !(switcherIcon as SwitcherIconRender).pure)
}

// ============================== Motion ==============================
let prevExpandedKeys: Key[] = props.expandedKeys
let prevData: FlattenNode[] = props.data || []
const transitionData = shallowRef<FlattenNode[]>(props.data || [])
const transitionRange = shallowRef<FlattenNode[]>([])
const motionType = ref<'show' | 'hide' | null>(null)

function onMotionEnd() {
  const latestData = props.data || []
  prevData = latestData
  transitionData.value = latestData
  transitionRange.value = []
  motionType.value = null

  props.onListChangeEnd?.()
}

watch(
  () => props.dragging,
  (dragging) => {
    if (!dragging) {
      onMotionEnd()
    }
  },
  { immediate: true },
)

watch(
  [() => props.expandedKeys, () => props.data],
  ([expandedKeys, data]) => {
    const diffExpanded = findExpandedKeys(prevExpandedKeys, expandedKeys)
    if (diffExpanded.key !== null) {
      // The nodes to show are in the longer list, which is the new one when a node is expanded
      const longer = diffExpanded.add ? data! : prevData
      const shorter = diffExpanded.add ? prevData : data!

      const keyIndex = shorter.findIndex(({ key }) => key === diffExpanded.key)
      const rangeNodes = getMinimumRangeTransitionRange(
        getExpandRange(shorter, longer, diffExpanded.key),
        props.virtual,
        props.height,
        props.itemHeight,
      )

      const newTransitionData: FlattenNode[] = shorter.slice()
      newTransitionData.splice(keyIndex + 1, 0, MotionFlattenData)
      transitionData.value = newTransitionData
      transitionRange.value = rangeNodes
      motionType.value = diffExpanded.add ? 'show' : 'hide'
    }
    else if (prevData !== data) {
      // If whole data changed, we just refresh the list
      prevData = data || []
      transitionData.value = data || []
    }
    prevExpandedKeys = expandedKeys || []
  },
  {
    immediate: true,
    flush: 'post',
  },
)

const mergedData = computed(() => (props.motion ? transitionData.value : (props.data || [])))

function onVisibleChange(originList: FlattenNode[]) {
  // The best match is using `fullList` - `originList` = `restList`
  // and check the `restList` to see if has the MOTION_KEY node
  // but this will cause performance issue for long list compare
  // we just check `originList` and repeat trigger `onMotionEnd`
  if (motionType.value && originList.every(item => itemKey(item) !== MOTION_KEY)) {
    onMotionEnd()
  }
}

// ============================== Nodes ===============================
/** Names of the data that `TreeNode` would render as attributes. */
function isNodeAttr(name: string) {
  return name === 'role' || name.startsWith('data-') || name.startsWith('aria-')
}

function getRowProps(treeNode: FlattenNode) {
  const { pos, data: nodeData, title, key, isStart, isEnd } = treeNode
  const mergedKey = getKey(key, pos)

  const rowProps: Record<string, any> = {}
  for (const name of Object.keys(nodeData || {})) {
    if (name !== 'key' && name !== 'children' && !isNodeAttr(name))
      rowProps[name] = nodeData[name]
  }

  return Object.assign(rowProps, getTreeNodeProps(mergedKey, treeNodeRequiredProps.value), {
    title,
    active: !!props.activeItem && mergedKey === props.activeItem.key,
    pos,
    data: nodeData,
    isStart,
    isEnd,
    treeId,
    // A new handler renders the node again
    onMouseMove: hasRenderCallback(nodeData) ? () => onNodeMouseMove() : onNodeMouseMove,
  })
}
</script>

<script lang="ts">
export { MOTION_KEY, MotionEntity } from './utils/motionUtil'
</script>

<template>
  <div :class="`${prefixCls}-treenode`" aria-hidden="true" :style="HIDDEN_STYLE">
    <div :class="`${prefixCls}-indent`">
      <div ref="indentMeasurerRef" :class="`${prefixCls}-indent-unit`" />
    </div>
  </div>

  <VirtualList
    v-bind="$attrs"
    ref="listRef"
    :data="mergedData"
    :item-key="itemKey"
    :height="height"
    :full-height="false"
    :virtual="virtual"
    :item-height="itemHeight"
    :scroll-width="scrollWidth"
    :prefix-cls="`${prefixCls}-list`"
    role="tree"
    :tabindex="focusable !== false && !disabled ? tabIndex : undefined"
    :aria-activedescendant="activeItem ? getId(treeId, activeItem.key) : undefined"
    :style="style"
    @contextmenu="onContextmenu"
    :on-scroll="onScroll"
    @keydown="onKeyDown"
    @focus="onFocus"
    @blur="onBlur"
    @mousedown="onMouseDown"
    :on-visible-change="onVisibleChange"
  >
    <template #default="{ item }">
      <MotionTreeNode
        v-if="item.key === MOTION_KEY"
        :motion="motion"
        :motion-nodes="transitionRange"
        :motion-type="motionType"
        :tree-node-required-props="treeNodeRequiredProps"
        :tree-id="treeId"
        :on-motion-start="onListChangeStart"
        :on-motion-end="onMotionEnd"
      />
      <TreeNode v-else v-bind="getRowProps(item)" />
    </template>
  </VirtualList>
</template>
