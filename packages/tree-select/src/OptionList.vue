<script setup lang="ts">
import type { RefOptionListProps } from '@v-c/select'
import type { DataEntity, TreeRef } from '@v-c/tree'
import type { CSSProperties } from 'vue'
import type { DataNode, Key } from './interface'
import { useBaseProps } from '@v-c/select'
import Tree, { UnstableContextKey } from '@v-c/tree'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { computed, provide, ref, shallowRef, watch } from 'vue'
import { useLegacyContext } from './LegacyContext'
import { useTreeSelectContext } from './TreeSelectContext'
import { getAllKeys, isCheckDisabled } from './utils/valueUtil'

defineOptions({ name: 'OptionList', inheritAttrs: false })

const HIDDEN_STYLE: CSSProperties = {
  width: 0,
  height: 0,
  display: 'flex',
  overflow: 'hidden',
  opacity: 0,
  border: 0,
  padding: 0,
  margin: 0,
}

// The comment that a `v-if` leaves is another one, which snapshots would show
const emptyNode = null

interface TreeEventInfo {
  node: { key: Key }
  selected?: boolean
  checked?: boolean
}

const baseProps = useBaseProps()
const context = useTreeSelectContext()
const legacyContext = useLegacyContext()

const treeRef = shallowRef<TreeRef | null>(null)

const renderNode = useRenderNode()

const memoTreeData = computed(() => context.value?.treeData || [])

const mergedCheckedKeys = computed(() => {
  if (!legacyContext.value?.checkable) {
    return null
  }

  return {
    checked: legacyContext.value.checkedKeys,
    halfChecked: legacyContext.value.halfCheckedKeys,
  }
})

// ========================== Scroll ==========================
watch(
  () => baseProps.value?.open,
  (open) => {
    if (open && !baseProps.value?.multiple && legacyContext.value?.checkedKeys?.length) {
      treeRef.value?.scrollTo({ key: legacyContext.value.checkedKeys[0] })
    }
  },
  { immediate: true },
)

// ========================== Events ==========================
function onListMouseDown(event: MouseEvent) {
  event.preventDefault()
}

function onInternalSelect(_: Key[], info: TreeEventInfo) {
  const { node } = info as any

  if (legacyContext.value?.checkable && isCheckDisabled(node as any)) {
    return
  }

  const checkedKeys = legacyContext.value?.checkedKeys || []

  context.value?.onSelect(node.key, {
    selected: !checkedKeys.includes(node.key),
    source: 'option',
  })

  if (!baseProps.value?.multiple) {
    baseProps.value?.toggleOpen(false)
  }
}

// =========================== Keys ===========================
// `undefined` leaves the tree uncontrolled, which is what lets it apply
// `defaultExpandAll`. The first expand / collapse turns it controlled.
const expandedKeys = ref<Key[] | undefined>(
  legacyContext.value?.treeDefaultExpandedKeys
  || (legacyContext.value?.treeDefaultExpandAll ? undefined : []),
)
const searchExpandedKeys = ref<Key[] | null>(null)

const mergedExpandedKeys = computed<Key[] | undefined>(() => {
  if (legacyContext.value?.treeExpandedKeys) {
    // Reads the whole context: a tree adds the parents of its first keys, and takes the keys
    // as they are from the next update on, whichever it is
    const { treeExpandedKeys } = { ...legacyContext.value }
    return [...treeExpandedKeys!]
  }

  if (baseProps.value?.searchValue) {
    return (searchExpandedKeys.value || expandedKeys.value) || []
  }

  return expandedKeys.value
})

function onInternalExpand(keys: Key[]) {
  expandedKeys.value = keys
  searchExpandedKeys.value = keys

  legacyContext.value?.onTreeExpand?.(keys)
}

// ========================== Search ==========================
function filterTreeNode(treeNode: any) {
  const searchValue = String(baseProps.value?.searchValue || '')
  if (!searchValue) {
    return false
  }

  const lowerSearchValue = searchValue.toLowerCase()
  const treeNodeFilterProp = legacyContext.value?.treeNodeFilterProp || 'value'

  return String(treeNode?.[treeNodeFilterProp]).toLowerCase().includes(lowerSearchValue)
}

watch(
  () => baseProps.value?.searchValue,
  (val, prevVal) => {
    if (val) {
      searchExpandedKeys.value = getAllKeys(memoTreeData.value, context.value?.fieldNames || {})
    }
    else if (prevVal && !expandedKeys.value && memoTreeData.value.length) {
      // Searching controlled the tree, and handing `undefined` back would
      // collapse it. Restore the expand-all state explicitly. Without data the
      // tree isn't mounted yet and will apply `defaultExpandAll` by itself.
      expandedKeys.value = getAllKeys(memoTreeData.value, context.value?.fieldNames || {})
    }
  },
  { immediate: true },
)

// ========================= Disabled =========================
const disabledCache = shallowRef<Map<Key, boolean>>(new Map())

watch(
  () => context.value?.leftMaxCount,
  (val) => {
    if (val) {
      disabledCache.value = new Map()
    }
  },
  { immediate: true },
)

function getDisabledWithCache(node: DataNode) {
  const value = (node as any)[context.value!.fieldNames.value as any] as Key
  if (!disabledCache.value.has(value)) {
    const entity = context.value?.valueEntities.get(value)
    const isLeaf = ((entity?.children || []) as DataEntity[]).length === 0

    if (!isLeaf) {
      const checkedKeys = legacyContext.value?.checkedKeys || []
      const checkableChildren = (entity?.children || []).filter(child =>
        !child.node.disabled
        && !(child.node as any).disableCheckbox
        && !checkedKeys.includes((child.node as any)[context.value!.fieldNames.value as any]),
      )

      disabledCache.value.set(value, checkableChildren.length > (context.value?.leftMaxCount || 0))
    }
    else {
      disabledCache.value.set(value, false)
    }
  }
  return disabledCache.value.get(value)
}

function nodeDisabled(node: DataNode) {
  const checkedKeys = legacyContext.value?.checkedKeys || []
  const nodeValue = (node as any)[context.value!.fieldNames.value as any] as Key

  if (checkedKeys.includes(nodeValue)) {
    return false
  }

  const leftMaxCount = context.value?.leftMaxCount ?? null
  if (leftMaxCount === null) {
    return false
  }

  if (leftMaxCount <= 0) {
    return true
  }

  // This is a low performance calculation
  if (context.value?.leafCountOnly && leftMaxCount) {
    return getDisabledWithCache(node) || false
  }

  return false
}

provide(UnstableContextKey, { nodeDisabled })

// ========================== Get First Selectable Node ==========================
function getFirstMatchingNode(nodes: DataNode[]): DataNode | null {
  for (const node of nodes) {
    if ((node as any).disabled || (node as any).selectable === false) {
      continue
    }

    if (baseProps.value?.searchValue) {
      if (filterTreeNode(node)) {
        return node
      }
    }
    else {
      return node
    }

    const children = (node as any)[context.value!.fieldNames.children as any] as DataNode[] | undefined
    if (children) {
      const matchInChildren = getFirstMatchingNode(children)
      if (matchInChildren) {
        return matchInChildren
      }
    }
  }
  return null
}

// ========================== Active ==========================
const activeKey = ref<Key | null>(null)
const activeEntity = computed(() => legacyContext.value?.keyEntities?.[String(activeKey.value)] as DataEntity | undefined)

watch(
  [() => baseProps.value?.open, () => baseProps.value?.searchValue],
  ([open]) => {
    if (!open) {
      return
    }

    const fieldNames = context.value?.fieldNames

    const getFirstNode = () => {
      const firstNode = getFirstMatchingNode(memoTreeData.value)
      return firstNode ? (firstNode as any)[fieldNames?.value as any] : null
    }

    let nextActiveKey: Key | null = null

    // single mode active first checked node
    if (!baseProps.value?.multiple && legacyContext.value?.checkedKeys?.length && !baseProps.value?.searchValue) {
      nextActiveKey = legacyContext.value.checkedKeys[0]
    }
    else {
      nextActiveKey = getFirstNode()
    }

    activeKey.value = nextActiveKey
  },
  { immediate: true },
)

// ========================= Keyboard =========================
function onKeyDown(event: KeyboardEvent) {
  const which = (event as any).which || (event as any).keyCode
  switch (which) {
    case KeyCode.UP:
    case KeyCode.DOWN:
    case KeyCode.LEFT:
    case KeyCode.RIGHT:
      treeRef.value?.onKeyDown(event)
      break
    case KeyCode.ENTER: {
      if (activeEntity.value) {
        const isNodeDisabled = nodeDisabled(activeEntity.value.node as any)
        const { selectable, value, disabled } = activeEntity.value.node as any
        if (selectable !== false && !disabled && !isNodeDisabled) {
          onInternalSelect([] as any, {
            node: { key: activeKey.value! },
            selected: !(legacyContext.value?.checkedKeys || []).includes(value),
          })
        }
      }
      return
    }
    case KeyCode.ESC:
      baseProps.value?.toggleOpen(false)
  }
}

function onKeyUp() {}
defineExpose<RefOptionListProps>({
  scrollTo: (scroll) => {
    treeRef.value?.scrollTo(scroll)
  },
  onKeyDown,
  onKeyUp,
})

// ========================== Render ==========================
function onActiveChange(key: Key | null) {
  activeKey.value = key
}

function getLoadData(): any {
  return baseProps.value?.searchValue ? undefined : legacyContext.value?.loadData
}
</script>

<template>
  <div v-if="!memoTreeData.length" role="listbox" :class="`${baseProps?.prefixCls}-empty`" @mousedown="onListMouseDown">
    <component :is="renderNode(baseProps?.notFoundContent)" />
  </div>
  <div v-else @mousedown="onListMouseDown">
    <span v-if="activeEntity && baseProps?.open" :style="HIDDEN_STYLE" aria-live="assertive">{{ activeEntity.node.value }}</span>
    <component :is="emptyNode" v-else />
    <Tree
      ref="treeRef"
      :focusable="false"
      :prefix-cls="`${baseProps?.prefixCls}-tree`"
      :tree-data="(memoTreeData as any)"
      :field-names="(context?.fieldNames as any)"
      :height="context?.listHeight"
      :item-height="context?.listItemHeight"
      :item-scroll-offset="context?.listItemScrollOffset"
      :virtual="context?.virtual !== false && context?.popupMatchSelectWidth !== false"
      :multiple="baseProps?.multiple"
      :icon="legacyContext?.treeIcon"
      :show-icon="legacyContext?.showTreeIcon"
      :switcher-icon="legacyContext?.switcherIcon"
      :show-line="legacyContext?.treeLine"
      :load-data="getLoadData()"
      :motion="legacyContext?.treeMotion"
      :active-key="activeKey"
      :checkable="legacyContext?.checkable"
      check-strictly
      :checked-keys="(mergedCheckedKeys as any)"
      :selected-keys="!legacyContext?.checkable ? (legacyContext?.checkedKeys || []) : []"
      :default-expand-all="legacyContext?.treeDefaultExpandAll"
      :title-render="context?.treeTitleRender"
      :expanded-keys="mergedExpandedKeys"
      :loaded-keys="legacyContext?.treeLoadedKeys"
      :on-active-change="onActiveChange"
      :on-select="(onInternalSelect as any)"
      :on-check="(onInternalSelect as any)"
      :on-expand="onInternalExpand"
      :on-load="legacyContext?.onTreeLoad"
      :filter-tree-node="filterTreeNode"
      :expand-action="context?.treeExpandAction"
      :on-scroll="context?.onPopupScroll"
      :class-names="context?.classNames?.popup"
      :styles="context?.styles?.popup"
    />
  </div>
</template>
