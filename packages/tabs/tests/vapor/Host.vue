<script setup lang="ts">
import type { TabsProps } from '../../src'
import Tabs from '../../src'

defineProps<{
  options: TabsProps
  /** Which parts of the tab bar come from slots. */
  bar?: 'default' | 'wrap' | 'own'
  title?: string
}>()
</script>

<template>
  <Tabs v-if="bar" v-bind="options">
    <template #renderTabBar="{ props: barProps, TabNavListComponent }">
      <header class="bar" :title="title">
        <component :is="TabNavListComponent" v-if="bar === 'default'" v-bind="barProps" />
        <component :is="TabNavListComponent" v-else-if="bar === 'wrap'" v-bind="barProps">
          <template #tab="{ node, tab, index }">
            <span class="wrap" :title="`${title} ${index} ${tab.key}`"><component :is="node" /></span>
          </template>
        </component>
        <button v-else class="own" @click="barProps.onTabClick('2', $event)">
          {{ barProps.activeKey }}
        </button>
      </header>
    </template>
  </Tabs>
  <Tabs v-else v-bind="options" />
</template>
