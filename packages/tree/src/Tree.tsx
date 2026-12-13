import type { VueNode } from '@v-c/util/dist/type'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties } from 'vue'
import type { DraggableConfig, NodeDragEventParams, NodeMouseEventHandler, NodeMouseEventParams, SemanticName } from './contextTypes'
import type {
  BasicDataNode,
  DataNode,
  Direction,
  EventDataNode,
  FieldNames,
  IconType,
  Key,
  KeyEntities,
  ScrollTo,
  TreeNodeProps,
} from './interface'
import type { NodeListRef } from './NodeList'
import type { AllowDrop } from './util'
import { clsx } from '@v-c/util'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import warning from '@v-c/util/dist/warning'
import { computed, defineComponent, onBeforeUnmount, onMounted, provide, reactive, ref, shallowRef, toRaw, watch, watchEffect } from 'vue'
import { TreeContextKey } from './contextTypes'
import DropIndicator from './DropIndicator'
import NodeList, { MOTION_KEY, MotionEntity } from './NodeList'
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
import getEntity from './utils/keyUtil'
import {
  convertDataToEntities,
  convertNodePropsToEventData,
  convertTreeToData,
  fillFieldNames,
  flattenTreeData,
  getTreeNodeProps,
  isLeafNode,
  warningWithoutKey,
} from './utils/treeUtil'

const MAX_RETRY_TIMES = 10

export interface CheckInfo<TreeDataType extends BasicDataNode = DataNode> {
  event: 'check'
  node: EventDataNode<TreeDataType>
  checked: boolean
  nativeEvent: MouseEvent
  checkedNodes: TreeDataType[]
  checkedNodesPositions?: { node: TreeDataType, pos: string }[]
  halfCheckedKeys?: Key[]
}

export type DraggableFn = (node: DataNode) => boolean
export type DraggableUnion = DraggableFn | boolean | DraggableConfig

export type ExpandAction = false | 'click' | 'doubleClick'
export type { SemanticName } from './contextTypes'

export interface TreeProps<TreeDataType extends BasicDataNode = DataNode> {
  prefixCls?: string
  className?: string
  style?: CSSProperties
  styles?: Partial<Record<SemanticName, CSSProperties>>
  classNames?: Partial<Record<SemanticName, string>>
  focusable?: boolean
  activeKey?: Key | null
  tabIndex?: number
  treeData?: TreeDataType[] // Generate treeNode by children
  fieldNames?: FieldNames
  showLine?: boolean
  showIcon?: boolean
  icon?: IconType
  selectable?: boolean
  expandAction?: ExpandAction
  disabled?: boolean
  multiple?: boolean
  checkable?: boolean | VueNode
  checkStrictly?: boolean
  draggable?: DraggableUnion
  defaultExpandParent?: boolean
  autoExpandParent?: boolean
  defaultExpandAll?: boolean
  defaultExpandedKeys?: Key[]
  expandedKeys?: Key[]
  defaultCheckedKeys?: Key[]
  checkedKeys?: Key[] | { checked: Key[], halfChecked: Key[] }
  defaultSelectedKeys?: Key[]
  selectedKeys?: Key[]
  allowDrop?: AllowDrop<TreeDataType>
  titleRender?: (node: TreeDataType) => any
  dropIndicatorRender?: (props: {
    dropPosition: -1 | 0 | 1
    dropLevelOffset: number
    indent: number
    prefixCls: string
    direction: Direction
  }) => any
  onMouseDown?: (e: MouseEvent) => void
  onFocus?: (e: FocusEvent) => void
  onBlur?: (e: FocusEvent) => void
  onKeyDown?: (e: KeyboardEvent) => void
  onContextMenu?: (e: MouseEvent) => void
  onClick?: NodeMouseEventHandler<TreeDataType>
  onDoubleClick?: NodeMouseEventHandler<TreeDataType>
  onScroll?: (e: Event) => void
  onExpand?: (expandedKeys: Key[], info: {
    node: EventDataNode<TreeDataType>
    expanded: boolean
    nativeEvent: MouseEvent
  }) => void
  onCheck?: (checked: { checked: Key[], halfChecked: Key[] } | Key[], info: CheckInfo<TreeDataType>) => void
  onSelect?: (
    selectedKeys: Key[],
    info: {
      event: 'select'
      selected: boolean
      node: EventDataNode<TreeDataType>
      selectedNodes: TreeDataType[]
      nativeEvent: MouseEvent
    },
  ) => void
  onLoad?: (
    loadKeys: Key[],
    info: {
      event: 'load'
      node: EventDataNode<TreeDataType>
    },
  ) => void
  loadData?: (treeNode: EventDataNode<TreeDataType>) => Promise<void>
  loadedKeys?: Key[]
  onMouseEnter?: (info: NodeMouseEventParams<TreeDataType>) => void
  onMouseLeave?: (info: NodeMouseEventParams<TreeDataType>) => void
  onRightClick?: (info: { event: MouseEvent, node: EventDataNode<TreeDataType> }) => void
  onDragStart?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragEnter?: (info: NodeDragEventParams<TreeDataType> & { expandedKeys: Key[] }) => void
  onDragOver?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragLeave?: (info: NodeDragEventParams<TreeDataType>) => void
  onDragEnd?: (info: NodeDragEventParams<TreeDataType>) => void
  onDrop?: (info: NodeDragEventParams<TreeDataType> & {
    dragNode: EventDataNode<TreeDataType>
    dragNodesKeys: Key[]
    dropPosition: number
    dropToGap: boolean
  }) => void
  /**
   * Used for `vc-tree-select` only.
   * Do not use in your production code directly since this will be refactor.
   */
  onActiveChange?: (key: Key | null) => void
  filterTreeNode?: (treeNode: EventDataNode<TreeDataType>) => boolean
  motion?: CSSMotionProps
  switcherIcon?: IconType

  // Virtual List
  height?: number
  itemHeight?: number
  scrollWidth?: number
  itemScrollOffset?: number
  virtual?: boolean

  // direction for drag logic
  direction?: Direction

  rootClassName?: string
  rootStyle?: CSSProperties

}

export interface TreeRef {
  scrollTo: ScrollTo
  onKeyDown: (event: any) => void
}

const defaultProps: Required<Pick<TreeProps, 'prefixCls' | 'showLine' | 'showIcon' | 'selectable' | 'multiple' | 'checkable' | 'disabled' | 'checkStrictly' | 'draggable' | 'defaultExpandParent' | 'autoExpandParent' | 'defaultExpandAll' | 'defaultExpandedKeys' | 'defaultCheckedKeys' | 'defaultSelectedKeys' | 'allowDrop' | 'expandAction' | 'focusable' | 'tabIndex' | 'virtual'>> = {
  prefixCls: 'vc-tree',
  showLine: false,
  showIcon: true,
  selectable: true,
  multiple: false,
  checkable: false,
  disabled: false,
  checkStrictly: false,
  draggable: false,
  defaultExpandParent: true,
  autoExpandParent: false,
  defaultExpandAll: false,
  defaultExpandedKeys: [],
  defaultCheckedKeys: [],
  defaultSelectedKeys: [],
  allowDrop: () => true,
  expandAction: false,
  focusable: true,
  tabIndex: 0,
  virtual: true,
}

const Tree = defineComponent<TreeProps>(
  (props = defaultProps, { slots, attrs, expose }) => {
    const mergedPrefixCls = computed(() => props.prefixCls)
    const mergedShowLine = computed(() => props.showLine)
    const mergedShowIcon = computed(() => props.showIcon)
    const mergedSelectable = computed(() => props.selectable)
    const mergedMultiple = computed(() => props.multiple)
    const mergedCheckable = computed(() => props.checkable)
    const mergedCheckStrictly = computed(() => props.checkStrictly)
    const mergedDisabled = computed(() => props.disabled)
    const mergedFocusable = computed(() => props.focusable)
    const mergedTabIndex = computed(() => props.tabIndex)
    const mergedVirtual = computed(() => props.virtual)
    const mergedAllowDrop = computed<AllowDrop<any>>(() => props.allowDrop!)

    const mergedFieldNames = computed(() => fillFieldNames(props.fieldNames))

    const slotTreeData = shallowRef<any[]>([])
    const slotTreeDataSignature = ref('')

    const mergedTreeData = computed(() => props.treeData || slotTreeData.value)

    const getTreeDataSignature = (data: any[]) => {
      const dig = (list: any[]): string => {
        return (list || []).map((node) => {
          const key = String(node?.key)
          const children = node?.children
          return `${key}{${children?.length ? dig(children) : ''}}`
        }).join('|')
      }
      return dig(data)
    }

    watchEffect(() => {
      warningWithoutKey(mergedTreeData.value as any, mergedFieldNames.value)
    })

    const entities = computed(() => {
      return convertDataToEntities(mergedTreeData.value as any, { fieldNames: mergedFieldNames.value })
    })

    const keyEntities = computed<KeyEntities<any>>(() => ({
      [MOTION_KEY]: MotionEntity,
      ...entities.value.keyEntities,
    }))

    const getInitExpandedKeys = () => {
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

    const expandedKeys = shallowRef<Key[]>(getInitExpandedKeys())
    // Slot `<TreeNode>` children are only parsed in render, so `keyEntities` is
    // empty when the initial keys are computed above. Recompute them once the
    // first non-empty slot tree is parsed, matching the treeData path.
    let pendingSlotInitExpand = !props.treeData

    const setExpandedKeys = (keys: Key[]) => {
      if (props.expandedKeys !== undefined) {
        return
      }
      expandedKeys.value = keys
    }
    // `undefined` means uncontrolled. Controlled -> uncontrolled resets to empty,
    // while toggling `autoExpandParent` in uncontrolled mode leaves state alone.
    // Copying the keys also tracks an in-place mutation of them.
    watch(() => [props.expandedKeys && [...props.expandedKeys], props.autoExpandParent] as const, ([keys], [prevKeys]) => {
      if (keys === undefined) {
        if (prevKeys !== undefined) {
          expandedKeys.value = []
        }
        return
      }

      const nextKeys = keys ?? []
      if (props.autoExpandParent) {
        expandedKeys.value = conductExpandParent(nextKeys, keyEntities.value)
        return
      }
      expandedKeys.value = nextKeys
    })

    const flattenNodes = computed(() => flattenTreeData(mergedTreeData.value as any, expandedKeys.value, mergedFieldNames.value))

    const selectedKeys = shallowRef<Key[]>(calcSelectedKeys(
      props?.selectedKeys || props.defaultSelectedKeys || [],
      { multiple: mergedMultiple.value },
    ) || [])
    // Copy in the getter so an in-place mutation (`keys.splice()`) is tracked too.
    watch(() => props.selectedKeys && [...props.selectedKeys], () => {
      // Controlled -> uncontrolled resets to empty
      selectedKeys.value = calcSelectedKeys(props.selectedKeys ?? [], { multiple: mergedMultiple.value }) || []
    })

    const setSelectedKeys = (keys: Key[]) => {
      if (props.selectedKeys !== undefined) {
        return
      }
      selectedKeys.value = keys
    }

    const getDefaultCheckedKeyEntity = () => {
      const parsed = parseCheckedKeys(props?.checkedKeys as any)
      if (parsed) {
        return {
          checkedKeys: parsed.checkedKeys || [],
          halfCheckedKeys: parsed.halfCheckedKeys || [],
        }
      }
      return {
        checkedKeys: props?.defaultCheckedKeys || [],
        halfCheckedKeys: [],
      }
    }
    const defaultCheckedKeyEntity = getDefaultCheckedKeyEntity()
    const rawCheckedKeys = shallowRef<Key[]>(defaultCheckedKeyEntity.checkedKeys)
    const setRawCheckedKeys = (keys: Key[]) => {
      if (props.checkedKeys !== undefined) {
        return
      }
      rawCheckedKeys.value = keys
    }
    watch(() => props.checkedKeys, () => {
      // Controlled -> uncontrolled resets to empty
      const parsed = props.checkedKeys === undefined ? null : parseCheckedKeys(props.checkedKeys)
      rawCheckedKeys.value = parsed?.checkedKeys || []
    })

    const rawHalfCheckedKeys = shallowRef<Key[]>(defaultCheckedKeyEntity.halfCheckedKeys)
    const setRawHalfCheckedKeys = (keys: Key[]) => {
      if (props.checkedKeys !== undefined) {
        return
      }
      rawHalfCheckedKeys.value = keys
    }
    watch(() => props.checkedKeys, () => {
      const parsed = props.checkedKeys === undefined ? null : parseCheckedKeys(props.checkedKeys)
      rawHalfCheckedKeys.value = parsed?.halfCheckedKeys || []
    })

    const mergedChecked = computed(() => {
      if (!mergedCheckable.value) {
        return { checkedKeys: [], halfCheckedKeys: [] }
      }

      let checkedKeysValue = rawCheckedKeys.value || []
      let halfCheckedKeysValue = rawHalfCheckedKeys.value || []

      if (!mergedCheckStrictly.value) {
        // Skip conduct check when tree data not ready to avoid warning:
        // `Tree missing follow keys: ...`
        const hasTreeEntity = Object.keys(keyEntities.value || {}).some(key => key !== MOTION_KEY)
        if (hasTreeEntity) {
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

    const [loadedKeys, setLoadedKeys] = useMergedState<Key[]>(() => [], {
      value: computed(() => props.loadedKeys === undefined ? undefined : props.loadedKeys) as any,
      // Controlled -> uncontrolled resets to empty
      postState: keys => keys ?? [],
    })
    const loadingKeys = ref<Key[]>([])

    const listChanging = ref(false)
    const [activeKey, setActiveKey] = useMergedState<Key | null>(null, {
      value: computed(() => props.activeKey === undefined ? undefined : props.activeKey) as any,
      // Controlled -> uncontrolled resets to `null`
      postState: key => key ?? null,
    })

    function onListChangeStart() {
      listChanging.value = true
    }

    function onListChangeEnd() {
      setTimeout(() => {
        listChanging.value = false
      })
    }

    const draggingNodeKey = ref<Key | null>(null)
    const dragChildrenKeys = ref<Key[]>([])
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

    const clearDelayedDragEnterLogic = () => {
      Object.values(delayedDragEnterLogic).forEach((timeoutId) => {
        clearTimeout(timeoutId)
      })
      delayedDragEnterLogic = {}
    }

    const listRef = ref<NodeListRef>()
    let focusedByMouse = false

    const getTreeNodeRequiredProps = computed(() => ({
      expandedKeys: expandedKeys.value || [],
      selectedKeys: selectedKeys.value || [],
      loadedKeys: loadedKeys.value || [],
      loadingKeys: loadingKeys.value || [],
      checkedKeys: mergedChecked.value.checkedKeys || [],
      halfCheckedKeys: mergedChecked.value.halfCheckedKeys || [],
      dragOverNodeKey: dragOverNodeKey.value,
      dropPosition: dropPosition.value,
      keyEntities: keyEntities.value,
    }))

    const getActiveItem = computed(() => {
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

    expose<TreeRef>({ scrollTo, onKeyDown })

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
        && !mergedDisabled.value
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
        ...getTreeNodeProps(key, getTreeNodeRequiredProps.value),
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
      else if (!mergedMultiple.value) {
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

      if (mergedCheckStrictly.value) {
        const nextCheckedKeys = checked ? arrAdd(oriCheckedKeys, key) : arrDel(oriCheckedKeys, key)
        const nextHalfCheckedKeys = arrDel(oriHalfCheckedKeys, key)

        checkedObj = { checked: nextCheckedKeys, halfChecked: nextHalfCheckedKeys }

        eventObj.checkedNodes = nextCheckedKeys
          .map(checkedKey => getEntity(keyEntities.value, checkedKey))
          .filter(Boolean)
          .map(entity => entity.node)

        setRawCheckedKeys(nextCheckedKeys)
        setRawHalfCheckedKeys(nextHalfCheckedKeys)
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

        setRawCheckedKeys(nextCheckedKeys)
        setRawHalfCheckedKeys(nextHalfCheckedKeys)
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

    const onWindowDragEnd = (event: DragEvent) => {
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

    const onNodeDragStart = (event: DragEvent, nodeProps: TreeNodeProps<any>) => {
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

    const onNodeDragEnter = (event: DragEvent, nodeProps: TreeNodeProps<any>) => {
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
        mergedAllowDrop.value,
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

    const onNodeDragOver = (event: DragEvent, nodeProps: TreeNodeProps<any>) => {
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
        mergedAllowDrop.value,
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

    const onNodeDragLeave = (event: DragEvent, nodeProps: TreeNodeProps<any>) => {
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

    const onNodeDrop = (event: DragEvent, _nodeProps: TreeNodeProps<any> | null, outsideTree = false) => {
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
        ...getTreeNodeProps(dropTargetKeyValue, getTreeNodeRequiredProps.value),
        active: getActiveItem.value?.key === dropTargetKeyValue,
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
      if (mergedDisabled.value)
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

      const activeItem = getActiveItem.value
      if (activeItem && activeItem.data) {
        const required = getTreeNodeRequiredProps.value

        const eventNode = convertNodePropsToEventData({
          ...getTreeNodeProps(activeKey.value!, required),
          data: activeItem.data,
          active: true,
        } as any)

        const entity = getEntity(keyEntities.value, activeKey.value!)
        const hasChildren = !!entity?.children?.length
        const expandable = !isLeafNode(activeItem.data.isLeaf, props.loadData, hasChildren, eventNode.loaded)

        const canCheck = mergedCheckable.value
          && !eventNode.disabled
          && eventNode.checkable !== false
          && !eventNode.disableCheckbox
        const canSelect = !mergedCheckable.value
          && mergedSelectable.value
          && !eventNode.disabled
          && eventNode.selectable !== false

        switch ((e as any).which || (e as any).keyCode) {
          case KeyCode.LEFT:
            if (expandable && expandedKeys.value.includes(activeKey.value!)) {
              onNodeExpand({} as any, eventNode)
            }
            else if (activeItem.parent) {
              onActiveChange(activeItem.parent.key)
            }
            e.preventDefault()
            break
          case KeyCode.RIGHT:
            if (expandable && !expandedKeys.value.includes(activeKey.value!)) {
              onNodeExpand({} as any, eventNode)
            }
            else if (activeItem.children && activeItem.children.length) {
              onActiveChange(activeItem.children[0].key)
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
      const draggable = props.draggable ?? defaultProps.draggable
      if (!draggable)
        return undefined
      if (typeof draggable === 'object')
        return draggable as DraggableConfig
      if (typeof draggable === 'function')
        return { nodeDraggable: draggable }
      return {}
    })

    const contextValue = reactive<any>({
      prefixCls: mergedPrefixCls.value,
      selectable: mergedSelectable.value,
      showIcon: mergedShowIcon.value,
      icon: props.icon,
      switcherIcon: props.switcherIcon,
      draggable: draggableConfig.value,
      draggingNodeKey: draggingNodeKey.value,
      checkable: mergedCheckable.value,
      checkStrictly: mergedCheckStrictly.value,
      disabled: mergedDisabled.value,
      keyEntities: keyEntities.value,
      dropLevelOffset: dropLevelOffset.value,
      dropContainerKey: dropContainerKey.value,
      dropTargetKey: dropTargetKey.value,
      dropPosition: dropPosition.value,
      indent: indent.value,
      dropIndicatorRender: (diProps: any) => {
        if (props.dropIndicatorRender)
          return props.dropIndicatorRender(diProps)
        return (
          <DropIndicator
            dropPosition={diProps.dropPosition}
            dropLevelOffset={diProps.dropLevelOffset}
            indent={diProps.indent}
          />
        )
      },
      dragOverNodeKey: dragOverNodeKey.value,
      direction: props.direction,
      loadData: props.loadData,
      filterTreeNode: props.filterTreeNode,
      titleRender: props.titleRender,
      allowDrop: mergedAllowDrop.value,
      styles: props.styles,
      classNames: props.classNames,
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
    })

    watchEffect(() => {
      contextValue.prefixCls = mergedPrefixCls.value
      contextValue.selectable = mergedSelectable.value
      contextValue.showIcon = mergedShowIcon.value
      contextValue.icon = props.icon
      contextValue.switcherIcon = props.switcherIcon
      contextValue.draggable = draggableConfig.value
      contextValue.draggingNodeKey = draggingNodeKey.value
      contextValue.checkable = mergedCheckable.value
      contextValue.checkStrictly = mergedCheckStrictly.value
      contextValue.disabled = mergedDisabled.value
      contextValue.keyEntities = keyEntities.value
      contextValue.dropLevelOffset = dropLevelOffset.value
      contextValue.dropContainerKey = dropContainerKey.value
      contextValue.dropTargetKey = dropTargetKey.value
      contextValue.dropPosition = dropPosition.value
      contextValue.indent = indent.value
      contextValue.dragOverNodeKey = dragOverNodeKey.value
      contextValue.direction = props.direction
      contextValue.loadData = props.loadData
      contextValue.filterTreeNode = props.filterTreeNode
      contextValue.titleRender = props.titleRender
      contextValue.styles = props.styles
      contextValue.classNames = props.classNames
      contextValue.allowDrop = mergedAllowDrop.value
    })

    provide(TreeContextKey, contextValue)

    return () => {
      const { treeData } = toRaw(props)
      if (!treeData) {
        const parsed = convertTreeToData(slots.default?.())
        const signature = getTreeDataSignature(parsed as any)
        if (signature !== slotTreeDataSignature.value) {
          slotTreeDataSignature.value = signature
          slotTreeData.value = parsed as any
          if (pendingSlotInitExpand && parsed.length) {
            pendingSlotInitExpand = false
            expandedKeys.value = getInitExpandedKeys()
          }
        }
      }
      else {
        pendingSlotInitExpand = false
      }

      const domProps = pickAttrs(attrs, { aria: true, data: true })
      return (
        <div
          class={clsx(
            mergedPrefixCls.value,
            props.className,
            props.rootClassName,
            {
              [`${mergedPrefixCls.value}-show-line`]: mergedShowLine.value,
            },
          )}
          style={props.rootStyle}
        >
          <NodeList
            ref={listRef}
            prefixCls={mergedPrefixCls.value!}
            style={props.style}
            data={flattenNodes.value as any}
            disabled={mergedDisabled.value}
            selectable={mergedSelectable.value}
            checkable={!!mergedCheckable.value}
            dragging={draggingNodeKey.value !== null}
            motion={props.motion}
            height={props.height}
            itemHeight={props.itemHeight}
            virtual={mergedVirtual.value}
            focusable={mergedFocusable.value}
            tabIndex={mergedTabIndex.value}
            activeItem={getActiveItem.value as any}
            onFocus={onFocus}
            onMouseDown={onMouseDown}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            onActiveChange={onActiveChange}
            onListChangeStart={onListChangeStart}
            onListChangeEnd={onListChangeEnd}
            onContextmenu={props.onContextMenu}
            onScroll={props.onScroll}
            scrollWidth={props.scrollWidth}
            {...getTreeNodeRequiredProps.value}
            {...domProps}
          />
        </div>
      )
    }
  },
  {
    name: 'Tree',
    inheritAttrs: false,
  },
)

export default Tree
