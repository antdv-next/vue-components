<script setup lang="ts">
import type { ListComponentProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, ref, useAttrs } from 'vue'
import GroupHeader from '../GroupHeader.vue'
import useGroupSegments from '../hooks/useGroupSegments'
import useItemKey from '../hooks/useItemKey'
import { toTaggedKey } from '../util'
import useRawListScroll from './useRawListScroll'

defineOptions({ name: 'ListyRawList', inheritAttrs: false })

const props = withDefaults(defineProps<ListComponentProps>(), { sticky: undefined })

const attrs = useAttrs() as { class?: any, style?: any, [key: string]: any }

// =============================== Refs ===============================
const holderRef = ref<HTMLDivElement>()
const scrollTo = useRawListScroll(
  holderRef,
  () => props.prefixCls,
  () => !!(props.sticky && props.group),
)

// =============================== Data ===============================
const groupData = useGroupSegments(() => props.data, () => props.group)

// ============================== Utils ===============================
const getItemKey = useItemKey(() => props.rowKey)

defineExpose({
  scrollTo,
})

/** Several listeners that Vue has merged are an array. */
function handleScroll(event: Event) {
  [props.onScroll].flat().forEach(onScroll => onScroll?.(event))
}

// ============================== Render ==============================
const renderNode = useRenderNode()

const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
</script>

<template>
  <div
    v-bind="restAttrs"
    ref="holderRef"
    :class="[prefixCls, { [`${prefixCls}-rtl`]: direction === 'rtl' }, attrs.class, classNames?.root]"
    :dir="direction"
    :style="[
      {
        maxHeight: `${height}px`,
        overflowY: height === undefined ? undefined : 'auto',
        overflowAnchor: 'none',
      },
      attrs.style,
      styles?.root,
    ]"
    @scroll="handleScroll"
  >
    <template v-if="group">
      <div
        v-for="[groupKey, groupItems] in groupData"
        :key="groupKey"
        :class="`${prefixCls}-group-section`"
        :data-key="toTaggedKey(groupKey, 'group')"
      >
        <GroupHeader
          :group="group"
          :group-key="groupKey"
          :group-items="groupItems.map(({ item }) => item)"
          :prefix-cls="prefixCls"
          :sticky="sticky"
          :class-name="classNames?.groupHeader"
          :style="styles?.groupHeader"
        />
        <div
          v-for="{ item, index } in groupItems"
          :key="getItemKey(item, index)"
          :class="[`${prefixCls}-item`, classNames?.item]"
          :style="styles?.item"
          :data-key="toTaggedKey(getItemKey(item, index), 'item')"
        >
          <component :is="renderNode(itemRender, item, index)" />
        </div>
      </div>
    </template>
    <template v-else>
      <div
        v-for="(item, index) in data"
        :key="getItemKey(item, index)"
        :class="[`${prefixCls}-item`, classNames?.item]"
        :style="styles?.item"
        :data-key="toTaggedKey(getItemKey(item, index), 'item')"
      >
        <component :is="renderNode(itemRender, item, index)" />
      </div>
    </template>
  </div>
</template>
