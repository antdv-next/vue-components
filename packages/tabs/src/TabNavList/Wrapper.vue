<script setup lang="ts">
import type { TabNavListWrapperProps } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import getTabBarProps from './getTabBarProps'
import TabNavList from './index.vue'

/** The tab bar of `renderTabBar`. Without it, `Tabs` renders the default one by itself. */
defineOptions({
  name: 'TabNavListWrapper',
  inheritAttrs: false,
})

const props = defineProps<TabNavListWrapperProps>()

const renderNode = useRenderNode()

const renderCustomTabBar = () => props.renderTabBar!(getTabBarProps(props), TabNavList)
</script>

<template>
  <component :is="renderNode(renderCustomTabBar)" />
</template>
