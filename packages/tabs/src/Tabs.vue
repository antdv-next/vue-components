<script setup lang="ts">
import type { RenderTabBar, TabsProps } from './interface'
import { clsx } from '@v-c/util'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import useSlotSource from '@v-c/util/dist/hooks/useSlotSource'
import isMobile from '@v-c/util/dist/isMobile'
import { computed, getCurrentInstance, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import useAnimateConfig from './hooks/useAnimateConfig'
import { provideTabContext } from './TabContext'
import TabNavList from './TabNavList/index.vue'
import TabNavListWrapper from './TabNavList/Wrapper.vue'
import TabPanelList from './TabPanelList/index.vue'
import { canGenerateIdInSetup, getUUid, setUUid } from './utils'

defineOptions({
  name: 'Tabs',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<TabsProps>(), {
  prefixCls: 'vc-tabs',
  tabPosition: 'top',
  animated: undefined,
  destroyOnHidden: undefined,
})
const slots = defineSlots<{
  /** `renderTabBar` for a template: `<component :is="TabNavListComponent" v-bind="props" />` is the default tab bar. */
  renderTabBar?: (info: { props: Record<string, any>, TabNavListComponent: any }) => any
}>()

const tabs = computed(() => (props.items || []).filter(item => item && typeof item === 'object' && 'key' in item))

const rtl = computed(() => props.direction === 'rtl')

const mergedAnimated = computed(() => useAnimateConfig(props.animated))
// ======================== Mobile ========================
const mobile = ref(false)
onMounted(() => {
  mobile.value = isMobile()
})

// ====================== Active Key ======================
const [mergedActiveKey, setMergedActiveKey] = useControlled(
  () => props.activeKey,
  props.activeKey ?? props.defaultActiveKey ?? tabs.value[0]?.key ?? '',
)

const activeIndex = ref(tabs.value.findIndex(item => item.key === mergedActiveKey.value))

const tabKeyStr = computed(() => tabs.value.map(tab => tab.key).join('_'))

watch([tabKeyStr, mergedActiveKey, activeIndex], async () => {
  await nextTick()
  activeIndex.value = tabs.value.findIndex(item => item.key === mergedActiveKey.value)
  let newActiveIndex = tabs.value.findIndex(tab => tab.key === mergedActiveKey.value)
  if (newActiveIndex === -1) {
    newActiveIndex = Math.max(0, Math.min(activeIndex.value, tabs.value.length - 1))
    setMergedActiveKey(tabs.value[newActiveIndex]?.key)
  }
  activeIndex.value = newActiveIndex
}, { immediate: true })

// ===================== Accessibility ====================
function generateId() {
  const uuid = getUUid()
  setUUid(uuid + 1)
  return `vc-tabs-${process.env.NODE_ENV === 'test' ? 'test' : uuid}`
}

// All tabs and panels render again when the id changes, so generate it before the first render.
// Only a server-rendered app needs it async, to avoid ssr mapping failed.
const mergedId = shallowRef(canGenerateIdInSetup(getCurrentInstance()) ? generateId() : null)

onMounted(() => {
  mergedId.value ??= generateId()
})

// ======================== Events ========================
function onInternalTabClick(key: string, e: MouseEvent | KeyboardEvent) {
  props.onTabClick?.(key, e)
  const isActiveChanged = key !== mergedActiveKey.value
  setMergedActiveKey(key)
  if (isActiveChanged) {
    props.onChange?.(key)
  }
}

// ======================== Render ========================
const renderTabBarSource = useSlotSource(slots, 'renderTabBar')

/** The slot as a function, which is another one once the slot is. */
const mergedRenderTabBar = computed<RenderTabBar | undefined>(() => {
  void renderTabBarSource.value
  if (props.renderTabBar || !slots.renderTabBar)
    return props.renderTabBar
  return (tabBarProps, TabNavListComponent) => slots.renderTabBar!({ props: tabBarProps, TabNavListComponent })
})

const memoizedValue = computed(() => {
  return { tabs: tabs.value, prefixCls: props.prefixCls }
})

provideTabContext(memoizedValue)

// `rtl` and `mobile` are no props of TabPanelList, but attributes of its element
</script>

<template>
  <div
    :id="id!"
    :class="[
      prefixCls,
      `${prefixCls}-${tabPosition}`,
      {
        [`${prefixCls}-mobile`]: mobile,
        [`${prefixCls}-editable`]: editable,
        [`${prefixCls}-rtl`]: rtl,
      },
      className,
    ]"
    :style="style"
    v-bind="$attrs"
  >
    <component
      :is="mergedRenderTabBar ? TabNavListWrapper : TabNavList"
      :id="mergedId"
      :active-key="mergedActiveKey!"
      :animated="mergedAnimated"
      :tab-position="tabPosition"
      :rtl="rtl"
      :mobile="mobile"
      :editable="editable"
      :locale="locale"
      :more="more"
      :tab-bar-gutter="tabBarGutter"
      :on-tab-click="onInternalTabClick"
      :on-tab-scroll="onTabScroll"
      :extra="tabBarExtraContent"
      :style="tabBarStyle"
      :get-popup-container="getPopupContainer"
      :popup-class-name="clsx(popupClassName, classNames?.popup)"
      :indicator="indicator"
      :scroll-position="scrollPosition"
      :styles="styles"
      :class-names="classNames"
      :render-tab-bar="mergedRenderTabBar"
    />
    <TabPanelList
      :id="mergedId"
      :active-key="mergedActiveKey!"
      :destroy-on-hidden="destroyOnHidden"
      :tab-position="tabPosition"
      :rtl="rtl"
      :mobile="mobile"
      :body-style="styles?.body"
      :body-class-name="classNames?.body"
      :content-style="styles?.content"
      :content-class-name="classNames?.content"
      :animated="mergedAnimated"
    />
  </div>
</template>
