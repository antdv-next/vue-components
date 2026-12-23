<script setup lang="ts">
import type { ScrollConfig, ScrollOffsetInfo, ListRef as VcVirtualListRef } from '@v-c/virtual-list'
import type { CSSProperties } from 'vue'
import type { ListComponentProps, ListyScrollToConfig } from '../interface'
import type { Row } from './useFlattenRows'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import VcVirtualList from '@v-c/virtual-list'
import { computed, shallowRef, useAttrs } from 'vue'
import GroupHeader from '../GroupHeader.vue'
import useGroupSegments from '../hooks/useGroupSegments'
import useItemKey from '../hooks/useItemKey'
import { toTaggedKey } from '../util'
import useFlattenRows from './useFlattenRows'
import useStickyGroupHeader from './useStickyGroupHeader'

defineOptions({ name: 'ListyVirtualList', inheritAttrs: false })

const props = withDefaults(defineProps<ListComponentProps>(), { sticky: undefined })

const attrs = useAttrs() as { class?: any, style?: any, [key: string]: any }

// =============================== Refs ===============================
const listRef = shallowRef<VcVirtualListRef>()

// =============================== Data ===============================
const groupData = useGroupSegments(() => props.data, () => props.group)

// =============================== Keys ===============================
const getItemKey = useItemKey(() => props.rowKey)

// ============================== Rows ================================
const flattenRows = computed(() => useFlattenRows(
  props.data,
  groupData.value,
  getItemKey,
  props.group,
))

const itemKeyToGroupKey = computed(() => {
  const itemGroupMap = new Map<string, any>()
  let currentGroupKey: any | undefined

  flattenRows.value.rows.forEach((row) => {
    if (row.type === 'group') {
      currentGroupKey = row.groupKey
    }
    else if (currentGroupKey !== undefined) {
      itemGroupMap.set(row.taggedKey, currentGroupKey)
    }
  })

  return itemGroupMap
})

function scrollTo(config?: ListyScrollToConfig) {
  if (!config || typeof config !== 'object') {
    listRef.value?.scrollTo(config as number | ScrollConfig | null)
    return
  }

  if ('groupKey' in config) {
    const { groupKey, align, offset } = config
    listRef.value?.scrollTo({
      key: toTaggedKey(groupKey, 'group'),
      align,
      offset,
    })
    return
  }

  if ('key' in config) {
    const taggedItemKey = toTaggedKey(config.key, 'item')
    const stickyGroupKey
      = props.sticky && props.group && config.align !== 'bottom'
        ? itemKeyToGroupKey.value.get(taggedItemKey)
        : undefined

    if (stickyGroupKey === undefined) {
      listRef.value?.scrollTo({ ...config, key: taggedItemKey })
      return
    }

    listRef.value?.scrollTo({
      ...config,
      key: taggedItemKey,
      offset: ({ getSize, align }: ScrollOffsetInfo) => {
        const baseOffset = config.offset ?? 0

        if (align !== 'top') {
          return baseOffset
        }

        // Use the measured header height so the item stays below it.
        const headerSize = getSize(toTaggedKey(stickyGroupKey, 'group'))
        const headerHeight = headerSize.bottom - headerSize.top

        return (
          baseOffset + (Number.isFinite(headerHeight) ? headerHeight : 0)
        )
      },
    })
    return
  }

  listRef.value?.scrollTo(config)
}

defineExpose({
  scrollTo,
})

// ============================== Sticky ==============================
const extraRender = useStickyGroupHeader({
  get enabled() {
    return !!(props.sticky && props.group)
  },
  get group() {
    return props.group
  },
  get groupKeys() {
    return flattenRows.value.groupKeys
  },
  get groupKeyToItems() {
    return flattenRows.value.groupKeyToItems
  },
  get prefixCls() {
    return props.prefixCls
  },
  listRef,
  get scrollWidth() {
    return props.scrollWidth
  },
  get headerClassName() {
    return props.classNames?.groupHeader
  },
  get headerStyle() {
    return props.styles?.groupHeader
  },
})

// ============================ Render Row ============================
const renderNode = useRenderNode()

function getRowStyle(style: CSSProperties | undefined): CSSProperties {
  return { ...style, ...(props.scrollWidth ? { width: `${props.scrollWidth}px` } : {}) }
}

// Shared by the rows, which render again only if these change
const itemClass = computed(() => clsx(`${props.prefixCls}-item`, props.classNames?.item))
const itemStyle = computed(() => getRowStyle(props.styles?.item))
const headerStyle = computed(() => getRowStyle(props.styles?.groupHeader))

function getGroupItems(row: Row) {
  return row.type === 'group' ? flattenRows.value.groupKeyToItems.get(row.groupKey) || [] : []
}

const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
</script>

<template>
  <VcVirtualList
    v-bind="restAttrs"
    ref="listRef"
    :data="flattenRows.rows"
    :direction="direction"
    :full-height="false"
    :height="height"
    :item-height="itemHeight"
    item-key="taggedKey"
    :on-scroll="onScroll"
    :scroll-width="scrollWidth"
    :prefix-cls="prefixCls"
    virtual
    :extra-render="extraRender"
    :class="[attrs.class, classNames?.root]"
    :style="[attrs.style, styles?.root]"
  >
    <template #default="{ item: row }">
      <GroupHeader
        v-if="row.type === 'group'"
        :group="group!"
        :group-key="row.groupKey"
        :group-items="getGroupItems(row)"
        :prefix-cls="prefixCls"
        :class-name="classNames?.groupHeader"
        :style="headerStyle"
      />
      <div v-else :class="itemClass" :style="itemStyle">
        <component :is="renderNode(itemRender, row.item, row.index)" />
      </div>
    </template>
  </VcVirtualList>
</template>
