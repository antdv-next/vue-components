<script setup lang="ts">
import type { TabNavListWrapperProps } from '../interface'
import RenderComponent from '@v-c/util/dist/RenderComponent'
import { computed, h, isVNode } from 'vue'
import TabNavList from './index.vue'

defineOptions({
  name: 'TabNavListWrapper',
  inheritAttrs: false,
})

const props = defineProps<TabNavListWrapperProps>()

const renderNode = computed(() => {
  const restProps = { ...props }
  delete (restProps as any).renderTabBar

  if (props.renderTabBar) {
    return props.renderTabBar(restProps, TabNavList)
  }

  return h(TabNavList, restProps)
})
</script>

<template>
  <!-- Without `key`, the one generated for `v-if` replaces the key of the node -->
  <component :is="renderNode" v-if="isVNode(renderNode)" :key="renderNode.key ?? undefined" />
  <RenderComponent v-else :render="renderNode" />
</template>
