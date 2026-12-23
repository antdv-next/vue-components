<script setup lang="ts">
import type { Key } from '@v-c/util/dist/type'
import type { ExtraRenderInfo } from '@v-c/virtual-list'
import type { CSSProperties } from 'vue'
import type { StickyHeaderParams } from './useStickyGroupHeader'
import Portal from '@v-c/portal'
import { computed } from 'vue'
import GroupHeader from '../GroupHeader.vue'
import { toTaggedKey } from '../util'

/**
 * The header pinned over the virtual list. A component, so that nothing else renders on
 * scroll. It reads both props late, as they consist of getters.
 */
defineOptions({ name: 'StickyGroupHeader' })

const props = defineProps<{
  info: ExtraRenderInfo
  params: StickyHeaderParams
}>()

// ============================== Utils ===============================
const HEADER_TOP_TOLERANCE = 1

function findActiveHeaderIndex<K extends Key>(
  groupKeys: K[],
  getHeaderTop: (groupKey: K) => number,
  scrollTop: number,
) {
  let left = 0
  let right = groupKeys.length - 1
  let activeIndex = 0

  while (left <= right) {
    const mid = Math.floor((left + right) / 2)

    if (getHeaderTop(groupKeys[mid]) <= scrollTop + HEADER_TOP_TOLERANCE) {
      activeIndex = mid
      left = mid + 1
    }
    else {
      right = mid - 1
    }
  }

  return activeIndex
}

function getGroupSize(groupKey: any) {
  return props.info.getSize(toTaggedKey(groupKey, 'group'))
}

const getContainer = () => props.params.listRef.value?.nativeElement

// The sticky header is the group whose section the viewport top sits in.
const activeHeaderIdx = computed(() => findActiveHeaderIndex(
  props.params.groupKeys,
  groupKey => getGroupSize(groupKey).top,
  props.info.scrollTop,
))
const currGroupKey = computed(() => props.params.groupKeys[activeHeaderIdx.value])
const groupItems = computed(() => props.params.groupKeyToItems.get(currGroupKey.value) || [])

const top = computed(() => {
  const nextGroupKey = props.params.groupKeys[activeHeaderIdx.value + 1]
  // Explicit undefined check: a falsy group key (0, '') is still a group.
  if (nextGroupKey === undefined)
    return 0
  const currentSize = getGroupSize(currGroupKey.value)
  const headerHeight = currentSize.bottom - currentSize.top
  return Math.min(
    0,
    getGroupSize(nextGroupKey).top - headerHeight - props.info.scrollTop,
  )
})

const style = computed(() => {
  const { scrollWidth, headerStyle } = props.params
  const { rtl, offsetX } = props.info
  const horizontalStyle: CSSProperties | undefined = scrollWidth
    ? {
        width: `${scrollWidth}px`,
        transform: `translateX(${rtl ? offsetX : -offsetX}px)`,
      }
    : undefined
  // `top` is the computed sticky-push offset and must win over any
  // user-supplied top in headerStyle, or the sticky behavior breaks.
  return { ...headerStyle, ...horizontalStyle, top: top.value } as CSSProperties
})
</script>

<template>
  <Portal open :get-container="getContainer">
    <div :class="`${params.prefixCls}-group-header-holder`">
      <GroupHeader
        fixed
        :group="params.group!"
        :group-key="currGroupKey"
        :group-items="groupItems"
        :prefix-cls="params.prefixCls"
        :class-name="params.headerClassName"
        :style="style"
      />
    </div>
  </Portal>
</template>
