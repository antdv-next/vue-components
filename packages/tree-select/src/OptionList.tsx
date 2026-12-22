import type { RefOptionListProps } from '@v-c/select'
import type { DataEntity, TreeRef } from '@v-c/tree'
import type { DataNode, FieldNames, Key } from './interface'
import { useBaseProps } from '@v-c/select'
import Tree, { UnstableContextKey } from '@v-c/tree'
import { KeyCode } from '@v-c/util'
import { computed, defineComponent, nextTick, provide, ref, shallowRef, watch } from 'vue'
import { useLegacyContext } from './LegacyContext'
import { useTreeSelectContext } from './TreeSelectContext'
import { getAllKeys, isCheckDisabled } from './utils/valueUtil'

const HIDDEN_STYLE = {
  width: 0,
  height: 0,
  display: 'flex',
  overflow: 'hidden',
  opacity: 0,
  border: 0,
  padding: 0,
  margin: 0,
}

interface TreeEventInfo {
  node: { key: Key }
  selected?: boolean
  checked?: boolean
}

const OptionList = defineComponent({
  name: 'OptionList',
  inheritAttrs: false,
  setup(_, { expose }) {
    const baseProps = useBaseProps()
    const context = useTreeSelectContext()
    const legacyContext = useLegacyContext()

    const treeRef = ref<TreeRef | null>(null)

    let memoFieldNames: FieldNames | undefined

    // A closed popup keeps the tree it shows until it opens again. Lazy loading
    // still needs the latest data, a load may finish after the popup is closed.
    const memoTreeData = computed<DataNode[]>((prevTreeData) => {
      const { treeData = [], fieldNames } = context.value || {}

      if (
        prevTreeData
        && !baseProps.value?.open
        && !legacyContext.value?.loadData
        && memoFieldNames?.value === fieldNames?.value
        && memoFieldNames?.children === fieldNames?.children
      ) {
        return prevTreeData
      }

      memoFieldNames = fieldNames
      return treeData
    })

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
    let renderedTreeData: DataNode[] | undefined

    const scrollTo: RefOptionListProps['scrollTo'] = (scroll) => {
      if (renderedTreeData === context.value?.treeData) {
        treeRef.value?.scrollTo(scroll as any)
      }
      else {
        // The tree gets the latest data by the next render
        nextTick(() => {
          treeRef.value?.scrollTo(scroll as any)
        })
      }
    }

    watch(
      () => baseProps.value?.open,
      (open) => {
        if (open && !baseProps.value?.multiple && legacyContext.value?.checkedKeys?.length) {
          scrollTo({ key: legacyContext.value.checkedKeys[0] } as any)
        }
      },
    )

    // ========================== Events ==========================
    const onListMouseDown = (event: MouseEvent) => {
      event.preventDefault()
    }

    const onInternalSelect = (_: Key[], info: TreeEventInfo) => {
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
        return [...legacyContext.value.treeExpandedKeys]
      }

      if (baseProps.value?.searchValue) {
        return (searchExpandedKeys.value || expandedKeys.value) || []
      }

      return expandedKeys.value
    })

    const onInternalExpand = (keys: Key[]) => {
      expandedKeys.value = keys
      searchExpandedKeys.value = keys

      legacyContext.value?.onTreeExpand?.(keys)
    }

    // ========================== Search ==========================
    const filterTreeNode = (treeNode: any) => {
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
        const treeData = context.value?.treeData || []
        if (val) {
          searchExpandedKeys.value = getAllKeys(treeData, context.value?.fieldNames || {})
        }
        else if (prevVal && !expandedKeys.value && treeData.length) {
          // Searching controlled the tree, and handing `undefined` back would
          // collapse it. Restore the expand-all state explicitly. Without data the
          // tree isn't mounted yet and will apply `defaultExpandAll` by itself.
          expandedKeys.value = getAllKeys(treeData, context.value?.fieldNames || {})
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

    const nodeDisabled = (node: DataNode) => {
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
    const getFirstMatchingNode = (nodes: DataNode[]): DataNode | null => {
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
    const onKeyDown = (event: KeyboardEvent) => {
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

    const onKeyUp = () => {}
    expose<RefOptionListProps>({
      scrollTo,
      onKeyDown,
      onKeyUp,
    })

    // ========================== Render ==========================
    return () => {
      const prefixCls = baseProps.value?.prefixCls
      const open = baseProps.value?.open
      const notFoundContent = baseProps.value?.notFoundContent

      const checkable = legacyContext.value?.checkable
      const checkedKeys = legacyContext.value?.checkedKeys || []
      const treeLoadedKeys = legacyContext.value?.treeLoadedKeys
      const treeDefaultExpandAll = legacyContext.value?.treeDefaultExpandAll
      const treeIcon = legacyContext.value?.treeIcon
      const showTreeIcon = legacyContext.value?.showTreeIcon
      const switcherIcon = legacyContext.value?.switcherIcon
      const treeLine = legacyContext.value?.treeLine
      const treeMotion = legacyContext.value?.treeMotion
      const loadData = legacyContext.value?.loadData
      const onTreeLoad = legacyContext.value?.onTreeLoad

      const {
        fieldNames,
        virtual,
        listHeight,
        listItemHeight,
        listItemScrollOffset,
        popupMatchSelectWidth,
        treeExpandAction,
        treeTitleRender,
        onPopupScroll,
        classNames,
        styles,
      } = context.value || ({} as any)

      renderedTreeData = memoTreeData.value

      if (renderedTreeData.length === 0) {
        return (
          <div role="listbox" class={`${prefixCls}-empty`} onMousedown={onListMouseDown}>
            {notFoundContent}
          </div>
        )
      }

      const syncLoadData = baseProps.value?.searchValue ? undefined : loadData
      return (
        <div onMousedown={onListMouseDown}>
          {activeEntity.value && open && (
            <span style={HIDDEN_STYLE} aria-live="assertive">
              {(activeEntity.value.node as any).value}
            </span>
          )}
          <Tree
            ref={(el: any) => {
              treeRef.value = el
            }}
            focusable={false}
            prefixCls={`${prefixCls}-tree`}
            treeData={renderedTreeData as any}
            fieldNames={fieldNames as any}
            height={listHeight}
            itemHeight={listItemHeight}
            itemScrollOffset={listItemScrollOffset}
            virtual={virtual !== false && popupMatchSelectWidth !== false}
            multiple={baseProps.value?.multiple}
            icon={treeIcon}
            showIcon={showTreeIcon}
            switcherIcon={switcherIcon}
            showLine={treeLine}
            loadData={syncLoadData as any}
            motion={treeMotion}
            activeKey={activeKey.value as any}
            // We handle keys by out instead tree self
            checkable={checkable}
            checkStrictly
            checkedKeys={mergedCheckedKeys.value as any}
            selectedKeys={!checkable ? checkedKeys : []}
            defaultExpandAll={treeDefaultExpandAll}
            titleRender={treeTitleRender}
            expandedKeys={mergedExpandedKeys.value as any}
            loadedKeys={treeLoadedKeys as any}
            // Proxy event out
            onActiveChange={(key) => {
              activeKey.value = key
            }}
            onSelect={onInternalSelect as any}
            onCheck={onInternalSelect as any}
            onExpand={onInternalExpand as any}
            onLoad={onTreeLoad as any}
            filterTreeNode={filterTreeNode as any}
            expandAction={treeExpandAction}
            onScroll={onPopupScroll}
            classNames={(classNames as any)?.popup}
            styles={(styles as any)?.popup}
          />
        </div>
      )
    }
  },
})

export default OptionList
