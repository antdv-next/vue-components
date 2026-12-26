import type { VueNode } from '@v-c/util'
import type { Ref } from 'vue'
import type {
  ExpandableConfig,
  ExpandableType,
  GetRowKey,
  Key,
  RenderExpandIcon,
  TriggerEventHandler,
} from '../interface'
import type { TableProps } from '../Table'
import { warning } from '@v-c/util'
import { computed, h, ref, unref } from 'vue'
import { INTERNAL_HOOKS } from '../constant'
import {
  DefaultExpandIcon,
  findAllChildrenKeys,
  renderExpandIcon,
  renderRowExpandIcon,
} from '../utils/expandUtil'
import { getExpandableProps } from '../utils/legacyUtil'

export type RenderExpandAll = (prefixCls: string) => VueNode

export default function useExpand<RecordType>(
  props: TableProps<RecordType>,
  mergedData: Ref<readonly RecordType[]> | readonly RecordType[],
  getRowKey: Ref<GetRowKey<RecordType>> | GetRowKey<RecordType>,
): [
  expandableConfig: Ref<ExpandableConfig<RecordType>>,
  expandableType: Ref<ExpandableType>,
  expandedKeys: Ref<Set<Key>>,
  expandIcon: Ref<RenderExpandIcon<RecordType>>,
  childrenColumnName: Ref<string>,
  onTriggerExpand: TriggerEventHandler<RecordType>,
  renderExpandAll: Ref<RenderExpandAll | undefined>,
] {
  const expandableConfig = computed(() => getExpandableProps(props))

  // `components` is often a new object on every parent render (VirtualTable always passes
  // one). Keep the wrapper for the same `ExpandIcon`, otherwise every render hands every
  // cell a new `expandIcon` and re-renders them all.
  let lastCustomizeExpandIcon: unknown
  let lastCustomizeExpandIconRender: RenderExpandIcon<RecordType> | undefined
  const mergedExpandIcon = computed<RenderExpandIcon<RecordType>>(() => {
    const customizeExpandIcon = props.components?.ExpandIcon
    if (customizeExpandIcon) {
      if (!lastCustomizeExpandIconRender || customizeExpandIcon !== lastCustomizeExpandIcon) {
        lastCustomizeExpandIcon = customizeExpandIcon
        lastCustomizeExpandIconRender = iconProps => renderRowExpandIcon(customizeExpandIcon, iconProps)
      }
      return lastCustomizeExpandIconRender
    }
    return expandableConfig.value.expandIcon || renderExpandIcon
  })

  const mergedChildrenColumnName = computed(
    () => expandableConfig.value.childrenColumnName || 'children',
  )

  const expandableType = computed<ExpandableType>(() => {
    if (expandableConfig.value.expandedRowRender) {
      return 'row'
    }

    const data = unref(mergedData) || []
    const childrenKey = mergedChildrenColumnName.value

    if (
      (props.expandable
        && props.internalHooks === INTERNAL_HOOKS
        && (props.expandable as any).__PARENT_RENDER_ICON__)
      || data.some(record => record && typeof record === 'object' && (record as any)[childrenKey])
    ) {
      return 'nest'
    }

    return false
  })

  const initialExpandedKeys = (() => {
    const config = expandableConfig.value
    if (config.defaultExpandedRowKeys) {
      return [...config.defaultExpandedRowKeys]
    }
    if (config.defaultExpandAllRows) {
      return findAllChildrenKeys<RecordType>(
        unref(mergedData) || [],
        unref(getRowKey),
        mergedChildrenColumnName.value,
      )
    }
    return []
  })()
  const innerExpandedKeys = ref<Key[]>(initialExpandedKeys)

  const getExpandedKeyList = (): readonly Key[] =>
    expandableConfig.value.expandedRowKeys || innerExpandedKeys.value || []

  // `expandableConfig` is rebuilt whenever any prop changes (including `data`), because
  // `getExpandableProps` spreads all props, so this computed re-runs on every data update.
  // Reuse the previous Set while the keys' contents are unchanged; otherwise every data
  // update hands every row a new Set and re-renders them all. Comparing contents (not the
  // array reference) iterates the source on every run, so in-place mutations of a reactive
  // keys array stay tracked, and it does not rely on computed value equality (Vue < 3.4).
  // The reused Set may hold an older key order, so only use it for lookups; events start
  // from `getExpandedKeyList()`.
  let lastExpandedKeys: Set<Key> | undefined
  const mergedExpandedKeys = computed(() => {
    const source = getExpandedKeyList()
    // Build the Set first so duplicate keys in `source` cannot make a different key set
    // look unchanged (e.g. ['a', 'b'] -> ['a', 'a']).
    const next = new Set(source)
    const prev = lastExpandedKeys
    if (prev && next.size === prev.size && [...next].every(key => prev.has(key))) {
      return prev
    }
    lastExpandedKeys = next
    return lastExpandedKeys
  })

  const onTriggerExpand: TriggerEventHandler<RecordType> = (record, event) => {
    const data = unref(mergedData) || []
    const rowKey = unref(getRowKey)(record, data.indexOf(record))

    const newExpandedKeys = new Set(getExpandedKeyList())
    const hasKey = newExpandedKeys.has(rowKey)
    if (hasKey) {
      newExpandedKeys.delete(rowKey)
    }
    else {
      newExpandedKeys.add(rowKey)
    }

    innerExpandedKeys.value = Array.from(newExpandedKeys)

    expandableConfig.value.onExpand?.(!hasKey, record)
    expandableConfig.value.onExpandedRowsChange?.(Array.from(newExpandedKeys))

    // Support vue v-model for expandedRowKeys
    props['onUpdate:expandedRowKeys']?.(Array.from(newExpandedKeys))

    event?.stopPropagation?.()
  }

  const expandableKeys = computed<Key[]>(() => {
    if (!expandableConfig.value.showExpandAll || !expandableType.value) {
      return []
    }

    const data = unref(mergedData) || []
    const mergedGetRowKey = unref(getRowKey)

    // Nested rows are expandable at every level, like `defaultExpandAllRows`
    if (expandableType.value === 'nest') {
      return findAllChildrenKeys<RecordType>(
        data,
        mergedGetRowKey,
        mergedChildrenColumnName.value,
        true,
      )
    }

    const rowExpandable = expandableConfig.value.rowExpandable
    return data.reduce<Key[]>((keys, record, index) => {
      if (!rowExpandable || rowExpandable(record)) {
        keys.push(mergedGetRowKey(record, index))
      }
      return keys
    }, [])
  })

  const allExpanded = computed(() =>
    expandableKeys.value.length > 0
    && expandableKeys.value.every(key => mergedExpandedKeys.value.has(key)),
  )

  const onTriggerExpandAll = (event: MouseEvent) => {
    event.stopPropagation()
    if (!expandableKeys.value.length) {
      return
    }

    const nextExpanded = !allExpanded.value
    const nextExpandedKeys = new Set(getExpandedKeyList())
    expandableKeys.value.forEach((key) => {
      if (nextExpanded) {
        nextExpandedKeys.add(key)
      }
      else {
        nextExpandedKeys.delete(key)
      }
    })

    const keys = [...nextExpandedKeys]
    innerExpandedKeys.value = keys
    expandableConfig.value.onExpandAll?.(nextExpanded)
    expandableConfig.value.onExpandedRowsChange?.(keys)
    props['onUpdate:expandedRowKeys']?.(keys)
  }

  // The function itself never changes: whoever calls it tracks what it reads. It creates a new
  // vnode each time, since the same one can't be mounted in two places.
  const renderExpandAllIcon: RenderExpandAll = prefixCls =>
    h((props.components?.ExpandIcon || DefaultExpandIcon) as any, {
      type: 'all',
      prefixCls,
      expanded: allExpanded.value,
      expandable: expandableKeys.value.length > 0,
      onClick: onTriggerExpandAll,
    })

  const renderExpandAll = computed(() =>
    expandableConfig.value.showExpandAll && expandableType.value ? renderExpandAllIcon : undefined,
  )

  if (
    process.env.NODE_ENV !== 'production'
    && expandableConfig.value.expandedRowRender
    && (unref(mergedData) || []).some((record: RecordType) => {
      return Array.isArray((record as any)?.[mergedChildrenColumnName.value])
    })
  ) {
    warning(false, '`expandedRowRender` should not use with nested Table')
  }

  return [
    expandableConfig as Ref<ExpandableConfig<RecordType>>,
    expandableType as Ref<ExpandableType>,
    mergedExpandedKeys as Ref<Set<Key>>,
    mergedExpandIcon as Ref<RenderExpandIcon<RecordType>>,
    mergedChildrenColumnName as Ref<string>,
    onTriggerExpand,
    renderExpandAll,
  ]
}
