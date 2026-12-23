<script setup lang="ts">
import type { ListyProps, ListyRef, ListyScrollToConfig } from './interface'
import { computed, shallowRef } from 'vue'
import RawList from './RawList/index.vue'
import VirtualList from './VirtualList/index.vue'

const props = withDefaults(defineProps<ListyProps>(), {
  sticky: undefined,
  virtual: true,
  prefixCls: 'vc-listy',
})

const data = computed(() => props.items || [])

const listRef = shallowRef<ListyRef>()

defineExpose({
  scrollTo: (config?: ListyScrollToConfig) => {
    listRef.value?.scrollTo(config)
  },
})
</script>

<template>
  <VirtualList
    v-if="virtual"
    ref="listRef"
    :data="data"
    :sticky="sticky"
    :item-height="itemHeight"
    :height="height"
    :group="group"
    :scroll-width="scrollWidth"
    :direction="direction"
    :prefix-cls="prefixCls"
    :row-key="rowKey"
    :class-names="classNames"
    :styles="styles"
    :on-scroll="onScroll"
    :item-render="itemRender!"
  />
  <RawList
    v-else
    ref="listRef"
    :data="data"
    :sticky="sticky"
    :item-height="itemHeight"
    :height="height"
    :group="group"
    :scroll-width="scrollWidth"
    :direction="direction"
    :prefix-cls="prefixCls"
    :row-key="rowKey"
    :class-names="classNames"
    :styles="styles"
    :on-scroll="onScroll"
    :item-render="itemRender!"
  />
</template>
