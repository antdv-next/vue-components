<script setup lang="ts">
import type { ExpandIconProps } from '../interface'
import { computed } from 'vue'

defineOptions({ name: 'DefaultExpandIcon' })

// No `onClick`: it is for the root like any other listener, also one added to a clone
const props = withDefaults(defineProps<{
  prefixCls: string
  type?: ExpandIconProps<any>['type']
  record?: any
  expanded?: boolean
  expandable?: boolean
}>(), {
  expanded: undefined,
  expandable: undefined,
})

const expandClassName = computed(() => {
  const { prefixCls, expandable, expanded } = props
  const state = !expandable ? 'spaced' : expanded ? 'expanded' : 'collapsed'
  return `${prefixCls}-row-expand-icon ${prefixCls}-row-${state}`
})
</script>

<template>
  <button
    v-if="expandable && type === 'all'"
    type="button"
    :aria-expanded="expanded"
    :aria-label="expanded ? 'Collapse all rows' : 'Expand all rows'"
    :class="expandClassName"
  />
  <span v-else :class="expandClassName" />
</template>
