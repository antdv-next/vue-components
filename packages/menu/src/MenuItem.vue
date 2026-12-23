<script setup lang="ts">
import type { MenuItemProps } from './interface'
import pickDefined from '@v-c/util/dist/pickDefined'
import { useAttrs } from 'vue'
import useEventKey from './hooks/useEventKey'
import useRecordPath from './hooks/useRecordPath'
import InternalMenuItem from './InternalMenuItem.vue'

defineOptions({ name: 'MenuItem', inheritAttrs: false })

const props = withDefaults(defineProps<MenuItemProps>(), {
  warnKey: undefined,
  disabled: undefined,
  itemIcon: undefined,
  extra: undefined,
})

const attrs = useAttrs()
const eventKey = useEventKey(props, 'MenuItem')

// ==================== Record KeyPath ====================
const measure = useRecordPath(eventKey)

// ======================== Render ========================
// Forward only props that are set: every undefined key costs a prop
// normalisation pass in InternalMenuItem and is spread again onto the DOM.
function getItemProps() {
  return { ...attrs, ...pickDefined(props), eventKey: eventKey.value } as any
}
</script>

<template>
  <InternalMenuItem v-if="!measure" v-bind="getItemProps()">
    <slot />
  </InternalMenuItem>
</template>
