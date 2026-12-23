<script setup lang="ts">
import type { Ref } from 'vue'
import type { PanelsProps } from './hooks/useItems'
import type { CollapseProps, Key } from './interface'
import { clsx } from '@v-c/util'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import omit from '@v-c/util/dist/omit'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, ref, toRef, useAttrs, useSlots } from 'vue'
import useChildren from './hooks/useChildren'
import useContentVersion from './hooks/useContentVersion'
import { convertItemsToPanels } from './hooks/useItems'
import CollapsePanel from './Panel.vue'

defineOptions({ name: 'VcCollapse', inheritAttrs: false })

const props = withDefaults(defineProps<CollapseProps>(), {
  prefixCls: 'vc-collapse',
  accordion: undefined,
  destroyOnHidden: undefined,
})

const attrs = useAttrs()
const slots = useSlots()
const renderNode = useRenderNode()

function getActiveKeysArray(activeKey: Key | Array<Key>) {
  let currentActiveKey = activeKey
  if (!Array.isArray(currentActiveKey)) {
    const activeKeyType = typeof currentActiveKey
    currentActiveKey
      = activeKeyType === 'number' || activeKeyType === 'string' || activeKeyType === 'bigint'
        ? [currentActiveKey]
        : []
  }
  return currentActiveKey.map(key => String(key))
}

const refWrapper = ref<HTMLDivElement>()

const [activeKey, setActiveKey] = useMergedState<
  Key | Key[],
  Ref<Array<Key>>
>([], {
  value: toRef(props, 'activeKey') as Ref<Key | Key[]>,
  onChange: v => props.onChange?.(v as Key[]),
  defaultValue: props.defaultActiveKey,
  postState: getActiveKeysArray,
})

function getActiveKey(key: Key) {
  if (props.accordion) {
    return activeKey.value[0] === key ? [] : [key]
  }

  const index = activeKey.value.indexOf(key)
  const isActive = index > -1
  if (isActive) {
    return activeKey.value.filter(item => item !== key)
  }

  return [...activeKey.value, key]
}
function onItemClick(key: Key) {
  activeKey.value = getActiveKey(key)
  setActiveKey(activeKey.value)
}

function isPanelActive(key: Key) {
  return props.accordion ? activeKey.value[0] === key : activeKey.value.includes(key)
}

defineExpose({
  ref: refWrapper,
})

// ======================== Panels ======================
// A new array whenever one of the items is changed in place
const itemsSnapshot = computed(() =>
  Array.isArray(props.items) ? props.items.map(item => ({ ...item })) : undefined,
)
const getContentVersion = useContentVersion(() => itemsSnapshot.value, () => activeKey.value)
const getChildren = useChildren(slots)

function getPanelsProps(): PanelsProps {
  const { prefixCls, accordion, openMotion, expandIcon, collapsible, destroyOnHidden, classNames, styles } = props
  return { prefixCls, accordion, openMotion, expandIcon, collapsible, onItemClick, destroyOnHidden, classNames, styles }
}

// Not a computed: a render of the parent may come from items that were changed in place
function getPanels() {
  const contentVersion = getContentVersion()
  return convertItemsToPanels(props.items!, getPanelsProps())
    .map(panel => ({ ...panel, props: { ...panel.props, contentVersion } }))
}

// ======================== Render ======================
const collapseClassName = computed(() => clsx(props.prefixCls, attrs.class as any))
// Not a computed: Vue only tracks the `attrs` that are there to be read, so it would miss the first one
const getRootAttrs = () => pickAttrs(omit(attrs, ['class', 'style']), { aria: true, data: true })
</script>

<template>
  <div
    ref="refWrapper"
    :class="collapseClassName"
    :style="(attrs as any).style"
    :role="accordion ? 'tablist' : undefined"
    v-bind="getRootAttrs()"
  >
    <template v-if="Array.isArray(items)">
      <CollapsePanel
        v-for="panel in getPanels()"
        :key="panel.key"
        :ref="panel.ref"
        v-bind="panel.props"
        :is-active="isPanelActive(panel.key)"
      />
    </template>
    <component :is="renderNode(getChildren(getPanelsProps(), isPanelActive))" v-else />
  </div>
</template>
