<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { EditableConfig, Tab, TabHandlers, TabNodeProps } from '../interface'
import type { RenderTabWrapper } from './interface'
import TabNode from './TabNode.vue'
import TabNodeWrapper from './TabNodeWrapper.vue'

/** On its own, because the nav list renders again for every measure, scroll and ink bar change. */
defineOptions({ name: 'TabNodeList' })

const props = defineProps<{
  prefixCls: string
  tabs: Tab[]
  tabCount: number
  activeKey: string
  focusKey?: string
  editable?: EditableConfig
  removeAriaLabel?: string
  gutterStyle: CSSProperties
  classNames: NonNullable<TabNodeProps['classNames']>
  styles: NonNullable<TabNodeProps['styles']>
  handlers: TabHandlers
  renderWrapper?: RenderTabWrapper
}>()

/** The same props as in the template, where Vapor updates them one by one. */
function getTabProps(tab: Tab, index: number): TabNodeProps {
  const { prefixCls, tabCount, activeKey, focusKey, editable, removeAriaLabel, gutterStyle, classNames, styles, handlers } = props
  return {
    prefixCls,
    tab,
    closable: tab.closable,
    active: tab.key === activeKey,
    focus: tab.key === focusKey,
    editable,
    removeAriaLabel,
    tabCount,
    currentPosition: index + 1,
    gutterStyle: index ? gutterStyle : undefined,
    className: classNames.item,
    classNames,
    styles,
    handlers,
  }
}
</script>

<template>
  <template v-if="renderWrapper">
    <TabNodeWrapper
      v-for="(tab, i) in tabs"
      :key="tab.key"
      :tab="tab"
      :index="i"
      :render-wrapper="renderWrapper"
      :get-tab-props="getTabProps"
    />
  </template>
  <template v-else>
    <TabNode
      v-for="(tab, i) in tabs"
      :key="tab.key"
      :prefix-cls="prefixCls"
      :tab="tab"
      :closable="tab.closable"
      :active="tab.key === activeKey"
      :focus="tab.key === focusKey"
      :editable="editable"
      :remove-aria-label="removeAriaLabel"
      :tab-count="tabCount"
      :current-position="i + 1"
      :gutter-style="i ? gutterStyle : undefined"
      :class-name="classNames.item"
      :class-names="classNames"
      :styles="styles"
      :handlers="handlers"
    />
  </template>
</template>
