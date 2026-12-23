<script setup lang="ts">
import type { SubMenuProps } from '../interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import { useFullPath, usePathTrackerProvider } from '../context/PathContext'
import { usePrivateContext } from '../context/PrivateContext'
import useChildren from '../hooks/useChildren'
import useEventKey from '../hooks/useEventKey'
import useRecordPath from '../hooks/useRecordPath'
import { forwardSlots } from '../utils/slotUtil'
import InternalSubMenu from './InternalSubMenu.vue'
import useSubMenu from './useSubMenu'

defineOptions({ name: 'SubMenu', inheritAttrs: false })

const props = withDefaults(defineProps<SubMenuProps>(), {
  title: undefined,
  internalPopupClose: undefined,
  warnKey: undefined,
  disabled: undefined,
  itemIcon: undefined,
  expandIcon: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const renderNode = useRenderNode()

const eventKey = useEventKey(props, 'SubMenu')
const connectedKeyPath = useFullPath(eventKey)
usePathTrackerProvider(connectedKeyPath)

// ==================== Record KeyPath ====================
const measure = useRecordPath(eventKey, connectedKeyPath)

// ======================== Render ========================
// Filter out undefined values
const validKeyPath = computed(() =>
  connectedKeyPath.value.filter((k): k is string => k !== undefined),
)
const getChildren = useChildren(slots, validKeyPath)
const state = measure ? undefined : useSubMenu(props, eventKey, connectedKeyPath, validKeyPath, getChildren)
const privateContext = usePrivateContext()

function renderSubMenuItem() {
  return privateContext._internalRenderSubMenuItem!(
    createNode(InternalSubMenu, () => ({ state }), forwardSlots(slots)),
    props,
    {
      get selected() { return state!.selected },
      get active() { return state!.active },
      get open() { return state!.open },
      get disabled() { return state!.disabled },
    },
  )
}
</script>

<template>
  <template v-if="state">
    <component :is="renderNode(renderSubMenuItem)" v-if="privateContext._internalRenderSubMenuItem" />
    <InternalSubMenu v-else :state="state">
      <slot />
    </InternalSubMenu>
  </template>
  <component :is="renderNode(getChildren())" v-else-if="getChildren" />
  <slot v-else />
</template>
