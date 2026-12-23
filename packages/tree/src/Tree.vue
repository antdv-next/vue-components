<script setup lang="ts">
import type { DraggableConfig, NodeMouseEventHandler, TreeContextProps } from './contextTypes'
import type { EventDataNode, Key, KeyEntities, NodeListRef, ScrollTo, TreeNodeProps, TreeProps, TreeRef } from './interface'
import type { AllowDrop } from './util'
import { clsx } from '@v-c/util'
import createNode from '@v-c/util/dist/createNode'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import { useSlotData } from '@v-c/util/dist/hooks/useSlotData'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import warning from '@v-c/util/dist/warning'
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, useAttrs, useSlots, watch, watchEffect } from 'vue'
import { TreeContextKey } from './contextTypes'
import DropIndicator from './DropIndicator.vue'
import NodeList from './NodeList.vue'
import {
  arrAdd,
  arrDel,
  calcDropPosition,
  calcSelectedKeys,
  conductExpandParent,
  getDragChildrenKeys,
  parseCheckedKeys,
  posToArr,
} from './util'
import { conductCheck } from './utils/conductUtil'
import convertTreeToData from './utils/convertTreeToData'
import {
  convertDataToEntities,
  convertNodePropsToEventData,
  fillFieldNames,
  flattenTreeData,
  getTreeNodeProps,
  isLeafNode,
  warningWithoutKey,
} from './utils/dataUtil'
import getEntity from './utils/keyUtil'
import { MOTION_KEY, MotionEntity } from './utils/motionUtil'

defineOptions({ name: 'Tree', inheritAttrs: false })

const props = withDefaults(defineProps<TreeProps>(), {
  prefixCls: 'vc-tree',
  showLine: false,
  showIcon: true,
  icon: undefined,
  selectable: true,
  multiple: false,
  checkable: false,
  disabled: false,
  checkStrictly: false,
  draggable: false,
  defaultExpandParent: true,
  autoExpandParent: false,
  defaultExpandAll: false,
  defaultExpandedKeys: () => [],
  defaultCheckedKeys: () => [],
  defaultSelectedKeys: () => [],
  allowDrop: () => true,
  expandAction: false,
  focusable: true,
  switcherIcon: undefined,
  tabIndex: 0,
  virtual: true,
})

const MAX_RETRY_TIMES = 10

const attrs = useAttrs()
const slots = useSlots()

const mergedFieldNames = computed(() => fillFieldNames(props.fieldNames))

const { data: slotTreeData, activate: activateSlotTreeData } = useSlotData<any>(slots, convertTreeToData)

const mergedTreeData = computed<any[]>(() => props.treeData || slotTreeData.value)

if (process.env.NODE_ENV !== 'production') {
  watchEffect(() => {
    warningWithoutKey(mergedTreeData.value, mergedFieldNames.value)
  })
}

const keyEntities = computed<KeyEntities<any>>(() => ({
  [MOTION_KEY]: MotionEntity,
  ...convertDataToEntities(mergedTreeData.value, { fieldNames: mergedFieldNames.value }).keyEntities,
}))

function getInitExpandedKeys() {
  if (props.expandedKeys !== undefined) {
    const controlledKeys = props.expandedKeys ?? []
    return props.autoExpandParent || props.defaultExpandParent
      ? conductExpandParent(controlledKeys, keyEntities.value)
      : controlledKeys
  }

  let keys: Key[] = []
  const defaultExpandAll = props.defaultExpandAll
  const defaultExpandParent = props.defaultExpandParent

  if (defaultExpandAll) {
    keys = Object.values(keyEntities.value)
      .filter(entity => entity.key !== MOTION_KEY)
      .map(entity => entity.key)
  }
  else {
    keys = props.defaultExpandedKeys || []
  }
  if (defaultExpandParent) {
    keys = conductExpandParent(keys, keyEntities.value)
  }

  return keys
}

// The nodes in the slot are only read when the tree renders, so there are none yet when the
// keys are computed in setup. The first ones that are read have them computed again, like
// with `treeData`. That is once: `treeData` or any other nodes leave the state alone.
const slotInit = computed<{ keys?: Key[] } | undefined>((prev) => {
  if (prev)
    return prev
  if (props.treeData)
    return {}
  return slotTreeData.value.length ? { keys: getInitExpandedKeys() } : undefined
})

/** Keys that were set while `slotInit` was pending give way to its keys. */
const expandedState = shallowRef({ keys: getInitExpandedKeys(), pending: true })
const expandedKeys = computed(() => {
  const { keys, pending } = expandedState.value
  return (pending && slotInit.value?.keys) || keys
})
function updateExpandedKeys(keys: Key[]) {
  expandedState.value = { keys, pending: !slotInit.value }
}

function setExpandedKeys(keys: Key[]) {
  if (props.expandedKeys !== undefined) {
    return
  }
  updateExpandedKeys(keys)
}
// `undefined` means uncontrolled. Controlled -> uncontrolled resets to empty,
// while toggling `autoExpandParent` in uncontrolled mode leaves state alone.
// Copying the keys also tracks an in-place mutation of them.
watch(() => [props.expandedKeys && [...props.expandedKeys], props.autoExpandParent] as const, ([keys], [prevKeys]) => {
  if (keys === undefined) {
    if (prevKeys !== undefined) {
      updateExpandedKeys([])
    }
    return
  }

  const nextKeys = keys ?? []
  if (props.autoExpandParent) {
    updateExpandedKeys(conductExpandParent(nextKeys, keyEntities.value))
    return
  }
  updateExpandedKeys(nextKeys)
})

const flattenNodes = computed(() => flattenTreeData(mergedTreeData.value, expandedKeys.value, mergedFieldNames.value))

const selectedKeys = shallowRef<Key[]>(calcSelectedKeys(
  props.selectedKeys || props.defaultSelectedKeys || [],
  { multiple: props.multiple },
) || [])
// Copy in the getter so an in-place mutation (`keys.splice()`) is tracked too.
watch(() => props.selectedKeys && [...props.selectedKeys], () => {
  // Controlled -> uncontrolled resets to empty
  selectedKeys.value = calcSelectedKeys(props.selectedKeys ?? [], { multiple: props.multiple }) || []
})

function setSelectedKeys(keys: Key[]) {
  if (props.selectedKeys !== undefined) {
    return
  }
  selectedKeys.value = keys
}

function getDefaultCheckedKeyEntity() {
  const parsed = parseCheckedKeys(props.checkedKeys as any)
  if (parsed) {
    return {
      checkedKeys: parsed.checkedKeys || [],
      halfCheckedKeys: parsed.halfCheckedKeys || [],
    }
  }
  return {
    checkedKeys: props.defaultCheckedKeys || [],
    halfCheckedKeys: [],
  }
}
const defaultCheckedKeyEntity = getDefaultCheckedKeyEntity()
const rawCheckedKeys = shallowRef<Key[]>(defaultCheckedKeyEntity.checkedKeys)
const rawHalfCheckedKeys = shallowRef<Key[]>(defaultCheckedKeyEntity.halfCheckedKeys)
function setRawCheckedKeys(keys: Key[], halfKeys: Key[]) {
  if (props.checkedKeys !== undefined) {
    return
  }
  rawCheckedKeys.value = keys
  rawHalfCheckedKeys.value = halfKeys
}
watch(() => props.checkedKeys, () => {
  // Controlled -> uncontrolled resets to empty
  const parsed = props.checkedKeys === undefined ? null : parseCheckedKeys(props.checkedKeys)
  rawCheckedKeys.value = parsed?.checkedKeys || []
  rawHalfCheckedKeys.value = parsed?.halfCheckedKeys || []
})

const hasTreeEntity = computed(() => Object.keys(keyEntities.value).some(key => key !== MOTION_KEY))

// `checkable` can be a vnode, which is another one with each render of the parent
const isCheckable = computed(() => !!props.checkable)

const mergedChecked = computed(() => {
  if (!isCheckable.value) {
    return { checkedKeys: [], halfCheckedKeys: [] }
  }

  let checkedKeysValue = rawCheckedKeys.value || []
  let halfCheckedKeysValue = rawHalfCheckedKeys.value || []

  if (!props.checkStrictly) {
    // Skip conduct check when tree data not ready to avoid warning:
    // `Tree missing follow keys: ...`
    if (hasTreeEntity.value) {
      const conductKeys = conductCheck(checkedKeysValue, true, keyEntities.value)
      checkedKeysValue = conductKeys.checkedKeys
      halfCheckedKeysValue = conductKeys.halfCheckedKeys
    }
  }

  return {
    checkedKeys: checkedKeysValue,
    halfCheckedKeys: halfCheckedKeysValue,
  }
})

const EMPTY_KEYS: Key[] = []

// Controlled -> uncontrolled resets to empty
const [innerLoadedKeys, setLoadedKeys] = useControlled<Key[]>(() => props.loadedKeys)
const loadedKeys = computed(() => innerLoadedKeys.value ?? EMPTY_KEYS)
const loadingKeys = shallowRef<Key[]>([])

const listChanging = ref(false)
// Controlled -> uncontrolled resets to `null`
const [innerActiveKey, setActiveKey] = useControlled<Key | null>(() => props.activeKey)
const activeKey = computed(() => innerActiveKey.value ?? null)

function onListChangeStart() {
  listChanging.value = true
}

function onListChangeEnd() {
  setTimeout(() => {
    listChanging.value = false
  })
}

const draggingNodeKey = ref<Key | null>(null)
const dragChildrenKeys = shallowRef<Key[]>([])
const indent = ref<number | null>(null)

const dropTargetKey = ref<Key | null>(null)
const dropPosition = ref<-1 | 0 | 1 | null>(null)
const dropContainerKey = ref<Key | null>(null)
const dropLevelOffset = ref<number | null>(null)
const dropTargetPos = ref<string | null>(null)
const dropAllowed = ref(true)
const dragOverNodeKey = ref<Key | null>(null)

let dragNodeProps: TreeNodeProps<any> | null = null
let dragStartMousePosition: { x: number, y: number } | null = null
let currentMouseOverDroppableNodeKey: Key | null = null

let delayedDragEnterLogic: Record<string, number> = {}
const loadingRetryTimes: Record<string, number> = {}

function clearDelayedDragEnterLogic() {
  Object.values(delayedDragEnterLogic).forEach((timeoutId) => {
    clearTimeout(timeoutId)
  })
  delayedDragEnterLogic = {}
}

const listRef = ref<NodeListRef>()
let focusedByMouse = false

function getTreeNodeRequiredProps() {
  return {
    expandedKeys: expandedKeys.value,
    selectedKeys: selectedKeys.value,
    loadedKeys: loadedKeys.value,
    loadingKeys: loadingKeys.value,
    checkedKeys: mergedChecked.value.checkedKeys,
    halfCheckedKeys: mergedChecked.value.halfCheckedKeys,
    dragOverNodeKey: dragOverNodeKey.value,
    dropPosition: dropPosition.value,
    keyEntities: keyEntities.value,
  }
}

const activeItem = computed(() => {
  if (activeKey.value === null)
    return null
  return flattenNodes.value.find(({ key }) => key === activeKey.value) || null
})

const scrollTo: ScrollTo = (scroll) => {
  // `autoExpand` only drives the uncontrolled state. When `expandedKeys` is
  // controlled the caller owns the expansion (see `useTree().getPath`).
  if (scroll && typeof scroll === 'object' && 'key' in scroll && scroll.key !== undefined && scroll.autoExpand && props.expandedKeys === undefined) {
    setExpandedKeys(arrAdd(expandedKeys.value, scroll.key))
  }

  listRef.value?.scrollTo(scroll)
}

defineExpose<TreeRef>({ scrollTo, onKeyDown })

function onActiveChange(newActiveKey: Key | null) {
  if (activeKey.value === newActiveKey)
    return

  setActiveKey(newActiveKey)

  if (newActiveKey !== null) {
    scrollTo({ key: newActiveKey, offset: props.itemScrollOffset || 0 })
  }

  props.onActiveChange?.(newActiveKey)
}

function offsetActiveKey(offset: number) {
  const nodes = flattenNodes.value
  const currentActiveKey = activeKey.value

  let index = nodes.findIndex(({ key }) => key === currentActiveKey)
  if (index === -1 && offset < 0) {
    index = nodes.length
  }

  index = (index + offset + nodes.length) % nodes.length
  const item = nodes[index]
  onActiveChange(item ? item.key : null)
}

function onFocus(e: FocusEvent) {
  if (
    e.target === e.currentTarget
    && !focusedByMouse
    && !props.disabled
    && activeKey.value === null
  ) {
    const visibleSelectedKey = selectedKeys.value.find((key) => {
      return flattenNodes.value.some(nodeItem => nodeItem.key === key)
    })

    if (visibleSelectedKey !== undefined) {
      onActiveChange(visibleSelectedKey)
    }
    else {
      onActiveChange(flattenNodes.value?.[0]?.key || null)
    }
  }
  props.onFocus?.(e)
}

function onBlur(e: FocusEvent) {
  onActiveChange(null)
  props.onBlur?.(e)
}

function onMouseDown(e: MouseEvent) {
  focusedByMouse = true
  props.onMouseDown?.(e)
}

function onGlobalMouseUp() {
  focusedByMouse = false
}

function onNodeLoad(treeNode: EventDataNode<any>) {
  const key = treeNode.key

  if (getEntity(keyEntities.value, key)?.children?.length)
    return

  const loadData = props.loadData
  if (!loadData || loadedKeys.value.includes(key) || loadingKeys.value.includes(key))
    return

  loadingKeys.value = arrAdd(loadingKeys.value, key)

  const promise = loadData(treeNode)
  const wrapped = Promise.resolve(promise)
    .then(() => {
      const newLoadedKeys = arrAdd(loadedKeys.value, key)

      props.onLoad?.(newLoadedKeys, {
        event: 'load',
        node: treeNode,
      })

      setLoadedKeys(newLoadedKeys)
      loadingKeys.value = arrDel(loadingKeys.value, key)
    })
    .catch((err) => {
      loadingKeys.value = arrDel(loadingKeys.value, key)

      loadingRetryTimes[String(key)] = (loadingRetryTimes[String(key)] || 0) + 1
      if (loadingRetryTimes[String(key)] >= MAX_RETRY_TIMES) {
        warning(false, 'Retry for `loadData` many times but still failed. No more retry.')
        setLoadedKeys(arrAdd(loadedKeys.value, key))
        return
      }

      throw err
    })

  wrapped.catch(() => {})

  return wrapped
}

function onNodeExpand(e: MouseEvent, treeNode: EventDataNode<any>) {
  const expanded = treeNode.expanded
  const key = (treeNode as any)[mergedFieldNames.value.key]

  // Do nothing when motion is in progress
  if (listChanging.value)
    return

  const targetExpanded = !expanded
  const certain = expandedKeys.value.includes(key)

  warning(
    (expanded && certain) || (!expanded && !certain),
    'Expand state not sync with index check',
  )

  const nextExpandedKeys = targetExpanded ? arrAdd(expandedKeys.value, key) : arrDel(expandedKeys.value, key)
  setExpandedKeys(nextExpandedKeys)

  props.onExpand?.(nextExpandedKeys, {
    node: treeNode,
    expanded: targetExpanded,
    nativeEvent: e,
  })

  if (targetExpanded && props.loadData) {
    const loadPromise = onNodeLoad(treeNode)
    if (loadPromise) {
      loadPromise.catch(() => {
        setExpandedKeys(arrDel(expandedKeys.value, key))
      })
    }
  }
}

function triggerExpandActionExpand(e: MouseEvent, treeNode: EventDataNode<any>) {
  const key = treeNode.key

  if (treeNode.isLeaf || e.shiftKey || e.metaKey || e.ctrlKey)
    return

  const node = flattenNodes.value.find(nodeItem => nodeItem.key === key)
  if (!node)
    return

  const eventNode = convertNodePropsToEventData({
    ...getTreeNodeProps(key, getTreeNodeRequiredProps()),
    data: node.data,
  } as any)

  onNodeExpand(e, eventNode)
}

const onNodeClick: NodeMouseEventHandler<any> = (e, treeNode) => {
  if (props.expandAction === 'click') {
    triggerExpandActionExpand(e, treeNode)
  }

  props.onClick?.(e, treeNode)
}

const onNodeDoubleClick: NodeMouseEventHandler<any> = (e, treeNode) => {
  if (props.expandAction === 'doubleClick') {
    triggerExpandActionExpand(e, treeNode)
  }

  props.onDoubleClick?.(e, treeNode)
}

const onNodeSelect: NodeMouseEventHandler<any> = (e, treeNode) => {
  const selected = treeNode.selected
  const key = (treeNode as any)[mergedFieldNames.value.key]
  const targetSelected = !selected

  let nextSelectedKeys = selectedKeys.value
  if (!targetSelected) {
    nextSelectedKeys = arrDel(nextSelectedKeys, key)
  }
  else if (!props.multiple) {
    nextSelectedKeys = [key]
  }
  else {
    nextSelectedKeys = arrAdd(nextSelectedKeys, key)
  }

  const selectedNodes = nextSelectedKeys
    .map((selectedKey) => {
      const entity = getEntity(keyEntities.value, selectedKey)
      return entity ? entity.node : null
    })
    .filter(Boolean)

  setSelectedKeys(nextSelectedKeys)

  props.onSelect?.(nextSelectedKeys, {
    event: 'select',
    selected: targetSelected,
    node: treeNode,
    selectedNodes,
    nativeEvent: e,
  })
}

function onNodeCheck(e: MouseEvent, treeNode: EventDataNode<any>, checked: boolean) {
  const { checkedKeys: oriCheckedKeys, halfCheckedKeys: oriHalfCheckedKeys } = mergedChecked.value
  const key = treeNode.key

  let checkedObj: { checked: Key[], halfChecked: Key[] } | Key[]

  const eventObj: any = {
    event: 'check',
    node: treeNode,
    checked,
    nativeEvent: e,
  }

  if (props.checkStrictly) {
    const nextCheckedKeys = checked ? arrAdd(oriCheckedKeys, key) : arrDel(oriCheckedKeys, key)
    const nextHalfCheckedKeys = arrDel(oriHalfCheckedKeys, key)

    checkedObj = { checked: nextCheckedKeys, halfChecked: nextHalfCheckedKeys }

    eventObj.checkedNodes = nextCheckedKeys
      .map(checkedKey => getEntity(keyEntities.value, checkedKey))
      .filter(Boolean)
      .map(entity => entity.node)

    setRawCheckedKeys(nextCheckedKeys, nextHalfCheckedKeys)
  }
  else {
    let { checkedKeys: nextCheckedKeys, halfCheckedKeys: nextHalfCheckedKeys } = conductCheck(
      [...oriCheckedKeys, key],
      true,
      keyEntities.value,
    )

    if (!checked) {
      const keySet = new Set(nextCheckedKeys)
      keySet.delete(key)
      ;({ checkedKeys: nextCheckedKeys, halfCheckedKeys: nextHalfCheckedKeys } = conductCheck(
        Array.from(keySet),
        { checked: false, halfCheckedKeys: nextHalfCheckedKeys },
        keyEntities.value,
      ))
    }

    checkedObj = nextCheckedKeys
    eventObj.checkedNodes = []
    eventObj.checkedNodesPositions = []
    eventObj.halfCheckedKeys = nextHalfCheckedKeys

    nextCheckedKeys.forEach((checkedKey) => {
      const entity = getEntity(keyEntities.value, checkedKey)
      if (!entity)
        return

      const { node, pos } = entity
      eventObj.checkedNodes.push(node)
      eventObj.checkedNodesPositions.push({ node, pos })
    })

    setRawCheckedKeys(nextCheckedKeys, nextHalfCheckedKeys)
  }

  props.onCheck?.(checkedObj, eventObj)
}

const onNodeMouseEnter: NodeMouseEventHandler<any> = (e, node) => {
  props.onMouseEnter?.({ event: e, node })
}

const onNodeMouseLeave: NodeMouseEventHandler<any> = (e, node) => {
  props.onMouseLeave?.({ event: e, node })
}

const onNodeContextMenu: NodeMouseEventHandler<any> = (e, node) => {
  if (props.onRightClick) {
    e.preventDefault()
    props.onRightClick({ event: e, node })
  }
}

function resetDragState() {
  dragOverNodeKey.value = null
  dropPosition.value = null
  dropLevelOffset.value = null
  dropTargetKey.value = null
  dropContainerKey.value = null
  dropTargetPos.value = null
  dropAllowed.value = false
}

function cleanDragState() {
  if (draggingNodeKey.value !== null) {
    draggingNodeKey.value = null
    dropPosition.value = null
    dropContainerKey.value = null
    dropTargetKey.value = null
    dropLevelOffset.value = null
    dropAllowed.value = true
    dragOverNodeKey.value = null
  }

  dragStartMousePosition = null
  currentMouseOverDroppableNodeKey = null
  dragChildrenKeys.value = []
  indent.value = null
}

function onWindowDragEnd(event: DragEvent) {
  onNodeDragEnd(event, null, true)
  window.removeEventListener('dragend', onWindowDragEnd)
}

onMounted(() => {
  window.addEventListener('mouseup', onGlobalMouseUp)
})

onBeforeUnmount(() => {
  clearDelayedDragEnterLogic()
  window.removeEventListener('dragend', onWindowDragEnd)
  window.removeEventListener('mouseup', onGlobalMouseUp)
})

function onNodeDragStart(event: DragEvent, nodeProps: TreeNodeProps<any>) {
  dragNodeProps = nodeProps
  dragStartMousePosition = { x: event.clientX, y: event.clientY }

  const newExpandedKeys = arrDel(expandedKeys.value, nodeProps.eventKey!)

  draggingNodeKey.value = nodeProps.eventKey!
  dragChildrenKeys.value = getDragChildrenKeys(nodeProps.eventKey!, keyEntities.value)
  indent.value = listRef.value?.getIndentWidth() || 0

  setExpandedKeys(newExpandedKeys)

  window.addEventListener('dragend', onWindowDragEnd)

  props.onDragStart?.({ event, node: convertNodePropsToEventData(nodeProps as any) })
}

function onNodeDragEnter(event: DragEvent, nodeProps: TreeNodeProps<any>) {
  const { pos, eventKey } = nodeProps
  if (currentMouseOverDroppableNodeKey !== eventKey) {
    currentMouseOverDroppableNodeKey = eventKey!
  }

  if (!dragNodeProps || !dragStartMousePosition) {
    resetDragState()
    return
  }

  const {
    dropPosition: nextDropPosition,
    dropLevelOffset: nextDropLevelOffset,
    dropTargetKey: nextDropTargetKey,
    dropContainerKey: nextDropContainerKey,
    dropTargetPos: nextDropTargetPos,
    dropAllowed: nextDropAllowed,
    dragOverNodeKey: nextDragOverNodeKey,
  } = calcDropPosition(
    event,
    dragNodeProps,
    nodeProps,
    indent.value || 0,
    dragStartMousePosition,
    props.allowDrop as AllowDrop<any>,
    flattenNodes.value as any,
    keyEntities.value,
    expandedKeys.value,
    props.direction,
  )

  if (dragChildrenKeys.value.includes(nextDropTargetKey) || !nextDropAllowed) {
    resetDragState()
    return
  }

  // Side effect for delay drag
  clearDelayedDragEnterLogic()

  if (dragNodeProps.eventKey !== nodeProps.eventKey) {
    delayedDragEnterLogic[pos!] = window.setTimeout(() => {
      if (draggingNodeKey.value === null)
        return

      let newExpandedKeys = [...expandedKeys.value]
      const entity = getEntity(keyEntities.value, nodeProps.eventKey!)
      if (entity && (entity.children || []).length) {
        newExpandedKeys = arrAdd(expandedKeys.value, nodeProps.eventKey!)
      }

      if (props.expandedKeys === undefined) {
        setExpandedKeys(newExpandedKeys)
      }

      props.onExpand?.(newExpandedKeys, {
        node: convertNodePropsToEventData(nodeProps as any),
        expanded: true,
        nativeEvent: event,
      })
    }, 800)
  }

  if (dragNodeProps.eventKey === nextDropTargetKey && nextDropLevelOffset === 0) {
    resetDragState()
    return
  }

  dragOverNodeKey.value = nextDragOverNodeKey
  dropPosition.value = nextDropPosition
  dropLevelOffset.value = nextDropLevelOffset
  dropTargetKey.value = nextDropTargetKey
  dropContainerKey.value = nextDropContainerKey
  dropTargetPos.value = nextDropTargetPos
  dropAllowed.value = nextDropAllowed

  props.onDragEnter?.({
    event,
    node: convertNodePropsToEventData(nodeProps as any),
    expandedKeys: expandedKeys.value,
  })
}

function onNodeDragOver(event: DragEvent, nodeProps: TreeNodeProps<any>) {
  if (!dragNodeProps || !dragStartMousePosition)
    return

  const {
    dropPosition: nextDropPosition,
    dropLevelOffset: nextDropLevelOffset,
    dropTargetKey: nextDropTargetKey,
    dropContainerKey: nextDropContainerKey,
    dropTargetPos: nextDropTargetPos,
    dropAllowed: nextDropAllowed,
    dragOverNodeKey: nextDragOverNodeKey,
  } = calcDropPosition(
    event,
    dragNodeProps,
    nodeProps,
    indent.value || 0,
    dragStartMousePosition,
    props.allowDrop as AllowDrop<any>,
    flattenNodes.value as any,
    keyEntities.value,
    expandedKeys.value,
    props.direction,
  )

  if (dragChildrenKeys.value.includes(nextDropTargetKey) || !nextDropAllowed)
    return

  if (dragNodeProps.eventKey === nextDropTargetKey && nextDropLevelOffset === 0) {
    if (
      !(
        dropPosition.value === null
        && dropLevelOffset.value === null
        && dropTargetKey.value === null
        && dropContainerKey.value === null
        && dropTargetPos.value === null
        && dropAllowed.value === false
        && dragOverNodeKey.value === null
      )
    ) {
      resetDragState()
    }
  }
  else if (
    !(
      nextDropPosition === dropPosition.value
      && nextDropLevelOffset === dropLevelOffset.value
      && nextDropTargetKey === dropTargetKey.value
      && nextDropContainerKey === dropContainerKey.value
      && nextDropTargetPos === dropTargetPos.value
      && nextDropAllowed === dropAllowed.value
      && nextDragOverNodeKey === dragOverNodeKey.value
    )
  ) {
    dropPosition.value = nextDropPosition
    dropLevelOffset.value = nextDropLevelOffset
    dropTargetKey.value = nextDropTargetKey
    dropContainerKey.value = nextDropContainerKey
    dropTargetPos.value = nextDropTargetPos
    dropAllowed.value = nextDropAllowed
    dragOverNodeKey.value = nextDragOverNodeKey
  }

  props.onDragOver?.({ event, node: convertNodePropsToEventData(nodeProps as any) })
}

function onNodeDragLeave(event: DragEvent, nodeProps: TreeNodeProps<any>) {
  const target = event.currentTarget as HTMLElement | null
  const related = event.relatedTarget as Node | null

  if (
    currentMouseOverDroppableNodeKey === nodeProps.eventKey
    && target
    && related
    && !target.contains(related)
  ) {
    resetDragState()
    currentMouseOverDroppableNodeKey = null
  }
  else if (
    currentMouseOverDroppableNodeKey === nodeProps.eventKey
    && target
    && !related
  ) {
    resetDragState()
    currentMouseOverDroppableNodeKey = null
  }

  props.onDragLeave?.({ event, node: convertNodePropsToEventData(nodeProps as any) })
}

function onNodeDragEnd(event: DragEvent, nodeProps: TreeNodeProps<any> | null, _outsideTree?: boolean) {
  dragOverNodeKey.value = null
  cleanDragState()

  if (nodeProps) {
    props.onDragEnd?.({ event, node: convertNodePropsToEventData(nodeProps as any) })
  }

  dragNodeProps = null
  window.removeEventListener('dragend', onWindowDragEnd)
}

function onNodeDrop(event: DragEvent, _nodeProps: TreeNodeProps<any> | null, outsideTree = false) {
  const dropAllowedValue = dropAllowed.value
  const dropPositionValue = dropPosition.value
  const dropTargetKeyValue = dropTargetKey.value
  const dropTargetPosValue = dropTargetPos.value
  const dragChildrenKeysValue = dragChildrenKeys.value
  const dragNodePropsValue = dragNodeProps

  if (!dropAllowedValue)
    return

  dragOverNodeKey.value = null
  cleanDragState()

  if (dropTargetKeyValue === null)
    return

  const abstractDropNodeProps = {
    ...getTreeNodeProps(dropTargetKeyValue, getTreeNodeRequiredProps()),
    active: activeItem.value?.key === dropTargetKeyValue,
    data: getEntity(keyEntities.value, dropTargetKeyValue)?.node,
  }

  warning(
    !dragChildrenKeysValue.includes(dropTargetKeyValue),
    'Can not drop to dragNode\'s children node. This is a bug of vc-tree. Please report an issue.',
  )

  const posArr = posToArr(dropTargetPosValue || '0')

  const dropResult: any = {
    event,
    node: convertNodePropsToEventData(abstractDropNodeProps as any),
    dragNode: dragNodePropsValue ? convertNodePropsToEventData(dragNodePropsValue as any) : null,
    dragNodesKeys: dragNodePropsValue
      ? [dragNodePropsValue.eventKey].concat(dragChildrenKeysValue)
      : dragChildrenKeysValue,
    dropToGap: dropPositionValue !== 0,
    dropPosition: (dropPositionValue || 0) + Number(posArr[posArr.length - 1]),
  }

  if (!outsideTree) {
    props.onDrop?.(dropResult)
  }

  dragNodeProps = null
}

function onKeyDown(e: KeyboardEvent) {
  if (props.disabled)
    return

  const nodes = flattenNodes.value
  switch ((e as any).which || (e as any).keyCode) {
    case KeyCode.UP:
      offsetActiveKey(-1)
      e.preventDefault()
      break
    case KeyCode.DOWN:
      offsetActiveKey(1)
      e.preventDefault()
      break
    case KeyCode.HOME:
      onActiveChange(nodes[0]?.key ?? null)
      e.preventDefault()
      break
    case KeyCode.END:
      onActiveChange(nodes[nodes.length - 1]?.key ?? null)
      e.preventDefault()
      break
  }

  const currentItem = activeItem.value
  if (currentItem && currentItem.data) {
    const required = getTreeNodeRequiredProps()

    const eventNode = convertNodePropsToEventData({
      ...getTreeNodeProps(activeKey.value!, required),
      data: currentItem.data,
      active: true,
    } as any)

    const entity = getEntity(keyEntities.value, activeKey.value!)
    const hasChildren = !!entity?.children?.length
    const expandable = !isLeafNode(currentItem.data.isLeaf, props.loadData, hasChildren, eventNode.loaded)

    const canCheck = props.checkable
      && !eventNode.disabled
      && eventNode.checkable !== false
      && !eventNode.disableCheckbox
    const canSelect = !props.checkable
      && props.selectable
      && !eventNode.disabled
      && eventNode.selectable !== false

    switch ((e as any).which || (e as any).keyCode) {
      case KeyCode.LEFT:
        if (expandable && expandedKeys.value.includes(activeKey.value!)) {
          onNodeExpand({} as any, eventNode)
        }
        else if (currentItem.parent) {
          onActiveChange(currentItem.parent.key)
        }
        e.preventDefault()
        break
      case KeyCode.RIGHT:
        if (expandable && !expandedKeys.value.includes(activeKey.value!)) {
          onNodeExpand({} as any, eventNode)
        }
        else if (currentItem.children && currentItem.children.length) {
          onActiveChange(currentItem.children[0].key)
        }
        e.preventDefault()
        break
      case KeyCode.ENTER:
      case KeyCode.SPACE:
        if (canCheck) {
          onNodeCheck({} as any, eventNode, !mergedChecked.value.checkedKeys.includes(activeKey.value!))
        }
        else if (canSelect) {
          onNodeSelect({} as any, eventNode)
        }
        break
    }
  }

  props.onKeyDown?.(e)
}

const draggableConfig = computed(() => {
  const { draggable } = props
  if (!draggable)
    return undefined
  if (typeof draggable === 'object')
    return draggable as DraggableConfig
  if (typeof draggable === 'function')
    return { nodeDraggable: draggable }
  return {}
})

// Getters, so that a node only follows what it reads
const contextValue: TreeContextProps<any> = {
  get prefixCls() { return props.prefixCls },
  get selectable() { return props.selectable },
  get showIcon() { return props.showIcon },
  get icon() { return props.icon },
  get switcherIcon() { return props.switcherIcon },
  get draggable() { return draggableConfig.value },
  get draggingNodeKey() { return draggingNodeKey.value },
  get checkable() { return props.checkable },
  get checkStrictly() { return props.checkStrictly },
  get disabled() { return props.disabled },
  get keyEntities() { return keyEntities.value },
  get dropLevelOffset() { return dropLevelOffset.value },
  get dropContainerKey() { return dropContainerKey.value },
  get dropTargetKey() { return dropTargetKey.value },
  get dropPosition() { return dropPosition.value },
  get indent() { return indent.value },
  dropIndicatorRender: (diProps) => {
    if (props.dropIndicatorRender)
      return props.dropIndicatorRender(diProps)
    const { dropPosition, dropLevelOffset, indent } = diProps
    return createNode(DropIndicator, () => ({ dropPosition, dropLevelOffset, indent }))
  },
  get dragOverNodeKey() { return dragOverNodeKey.value },
  get direction() { return props.direction },
  get loadData() { return props.loadData },
  get filterTreeNode() { return props.filterTreeNode },
  get titleRender() { return props.titleRender },
  get allowDrop() { return props.allowDrop as AllowDrop<any> },
  get styles() { return props.styles },
  get classNames() { return props.classNames },
  onNodeClick,
  onNodeDoubleClick,
  onNodeExpand,
  onNodeSelect,
  onNodeCheck,
  onNodeLoad,
  onNodeMouseEnter,
  onNodeMouseLeave,
  onNodeContextMenu,
  onNodeDragStart,
  onNodeDragEnter,
  onNodeDragOver,
  onNodeDragLeave,
  onNodeDragEnd,
  onNodeDrop,
}

provide(TreeContextKey, contextValue)

/** Comes first in the template: the nodes in the slot can only be read while it renders. */
function getRootClass() {
  if (!props.treeData)
    activateSlotTreeData()
  const { prefixCls, className, rootClassName, showLine } = props
  return clsx(prefixCls, className, rootClassName, {
    [`${prefixCls}-show-line`]: showLine,
  })
}

// Not a computed: Vue only tracks the `attrs` that are there to be read, so it would miss the first one
const getDomProps = () => pickAttrs(attrs, { aria: true, data: true })
</script>

<template>
  <div :class="getRootClass()" :style="rootStyle">
    <NodeList
      ref="listRef"
      :prefix-cls="prefixCls"
      :style="style"
      :data="flattenNodes"
      :disabled="disabled"
      :selectable="selectable"
      :checkable="isCheckable"
      :dragging="draggingNodeKey !== null"
      :motion="motion"
      :height="height"
      :item-height="itemHeight"
      :virtual="virtual"
      :focusable="focusable"
      :tab-index="tabIndex"
      :active-item="activeItem"
      :on-focus="onFocus"
      :on-mouse-down="onMouseDown"
      :on-blur="onBlur"
      :on-key-down="onKeyDown"
      :on-active-change="onActiveChange"
      :on-list-change-start="onListChangeStart"
      :on-list-change-end="onListChangeEnd"
      :on-contextmenu="onContextMenu"
      :on-scroll="onScroll"
      :scroll-width="scrollWidth"
      :expanded-keys="expandedKeys"
      :selected-keys="selectedKeys"
      :loaded-keys="loadedKeys"
      :loading-keys="loadingKeys"
      :checked-keys="mergedChecked.checkedKeys"
      :half-checked-keys="mergedChecked.halfCheckedKeys"
      :drag-over-node-key="dragOverNodeKey"
      :drop-position="dropPosition"
      :key-entities="keyEntities"
      v-bind="getDomProps()"
    />
  </div>
</template>
