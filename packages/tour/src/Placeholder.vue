<script setup lang="ts">
import type { PortalProps } from '@v-c/portal'
import type { Ref } from 'vue'
import Portal from '@v-c/portal'
import { computed } from 'vue'

defineOptions({ name: 'TourPlaceholder', inheritAttrs: false })

const props = withDefaults(defineProps<PlaceholderProps>(), {
  open: undefined,
  autoLock: undefined,
  getContainer: undefined,
})

export interface PlaceholderProps
  extends Pick<PortalProps, 'open' | 'autoLock' | 'getContainer'> {
  domRef: Ref<HTMLDivElement | null>
  fallbackDOM: () => HTMLElement | null
}

function getDom() {
  return props.domRef.value ?? props.fallbackDOM?.()
}

/** The same one for each render, and called before the trigger asks for the element. */
function setDom(element: any) {
  // eslint-disable-next-line vue/no-mutating-props
  props.domRef.value = element
}

defineExpose({
  getDom,
  __$el: computed(getDom),
})
</script>

<template>
  <Portal :open="open" :auto-lock="autoLock" :get-container="getContainer">
    <div :ref="setDom" v-bind="$attrs" />
  </Portal>
</template>
