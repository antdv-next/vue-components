<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { AnimatedConfig, Tab, TabPosition } from '../interface'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, reactive, watch } from 'vue'
import { useTabContext } from '../TabContext'
import isPersisted from './isPersisted'
import TabPane from './TabPane.vue'

interface TabPanelListProps {
  activeKey: string
  id: string | null
  animated?: AnimatedConfig
  tabPosition?: TabPosition
  destroyOnHidden?: boolean
  bodyStyle?: CSSProperties
  bodyClassName?: string
  contentStyle?: CSSProperties
  contentClassName?: string
}

const props = defineProps<TabPanelListProps>()

const ctx = useTabContext()
const tabs = computed<Tab[]>(() => ctx?.value.tabs || [])
const prefixCls = computed(() => ctx?.value.prefixCls || '')

const tabPaneAnimated = computed(() => props.animated?.tabPane === true)
// rc-tabs 1.11.0 semantic rename: each pane is now `${prefixCls}-content`
// (was `${prefixCls}-tabpane`); the inner wrapper became `${prefixCls}-body`.
const tabPanePrefixCls = computed(() => `${prefixCls.value}-content`)
const transitionProps = computed(() => props.animated?.tabPaneMotion ?? getTransitionProps(tabPanePrefixCls.value))

function isDestroyOnHidden(item: Tab) {
  return (props.destroyOnHidden ?? item.destroyOnHidden) === true
}

function shouldDestroyOnHidden(item: Tab) {
  return !item.forceRender && isDestroyOnHidden(item)
}

// Track which panes have ever been active, mirroring rc-motion's `renderedRef`:
// once a pane has been visible it stays mounted (keep-alive) unless destroyed.
const visitedKeys = reactive(new Set<string>())
watch(
  () => props.activeKey,
  (key) => {
    if (key != null)
      visitedKeys.add(key)
  },
  { immediate: true },
)

// Decide whether a pane's content is mounted, replicating CSSMotion (STATUS_NONE,
// leavedClassName always truthy):
//   active                          -> mounted
//   forceRender                     -> mounted (forceRender wins over destroy)
//   destroyOnHidden && inactive     -> unmounted
//   visited before (keep-alive)     -> mounted
//   never visited (lazy)            -> unmounted
function shouldRender(item: Tab) {
  if (item.key === props.activeKey)
    return true
  if (item.forceRender)
    return true
  if (isDestroyOnHidden(item))
    return false
  return visitedKeys.has(item.key)
}

const renderedTabs = computed(() => tabs.value.filter(shouldRender))

// ============================= Motion =============================
const shownKey = useAfterMotion(() => props.activeKey)

// 动画模式下不能绑定 `-hidden`(display: none):它会在切换瞬间生效,
// 离场面板的 leave 过渡(绝对定位交叉淡出)会被直接杀掉。
// 可见性统一交给 v-show(含 forceRender 的非激活面板),由它在
// leave 结束后写入 display:none,对齐 rc-tabs 的 leavedClassName 时机。
function isShown(item: Tab) {
  return shouldDestroyOnHidden(item) || item.key === shownKey.value
}

// A pane that is destroyed has no `v-show` to wait for the motion, so it is created later instead.
// It is removed at once, or it would still render what was changed along with it.
function isMounted(item: Tab) {
  return shouldRender(item) && (!shouldDestroyOnHidden(item) || item.key === shownKey.value)
}

function getMotionProps(item: Tab) {
  return {
    ...transitionProps.value,
    persisted: isPersisted(shouldDestroyOnHidden(item), item.key === props.activeKey),
  }
}
</script>

<template>
  <div :class="`${prefixCls}-body-holder`">
    <div
      :class="[
        `${prefixCls}-body`,
        `${prefixCls}-body-${tabPosition}`,
        { [`${prefixCls}-body-animated`]: tabPaneAnimated },
        bodyClassName,
      ]"
      :style="bodyStyle"
    >
      <template v-if="tabPaneAnimated">
        <Transition v-for="item in tabs" :key="item.key" v-bind="getMotionProps(item)">
          <TabPane
            v-if="isMounted(item)"
            :id="id"
            :prefix-cls="tabPanePrefixCls"
            :tab-key="item.key"
            :active="item.key === activeKey"
            :shown="isShown(item)"
            :content-style="contentStyle"
            :content-class-name="contentClassName"
            :style="item.style"
            :class-name="item.className"
            :children="item.children"
          />
        </Transition>
      </template>
      <template v-else>
        <TabPane
          v-for="item in renderedTabs"
          :id="id"
          :key="item.key"
          :prefix-cls="tabPanePrefixCls"
          :tab-key="item.key"
          :active="item.key === activeKey"
          :shown="item.key === activeKey || item.forceRender || shouldDestroyOnHidden(item)"
          :content-style="contentStyle"
          :content-class-name="contentClassName"
          :hidden-class="item.key !== activeKey"
          :style="item.style"
          :class-name="item.className"
          :children="item.children"
        />
      </template>
    </div>
  </div>
</template>
