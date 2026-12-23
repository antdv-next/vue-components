<script setup lang="ts">
import type { ContentProps } from '../interface'
import { clsx } from '@v-c/util'
import { computed, ref } from 'vue'

defineOptions({ name: 'NotificationListContent', inheritAttrs: false })

const props = defineProps<ContentProps>()

const contentRef = ref<HTMLDivElement | null>(null)
const contentPrefixCls = computed(() => `${props.listPrefixCls}-content`)

let prevHeight = props.height

defineExpose({
  nativeElement: contentRef,
})

/** Compares with the previous render, so it must be called once in each. */
function getHeightStatus() {
  const heightStatus = props.height < prevHeight ? 'decrease' : 'increase'
  prevHeight = props.height
  return heightStatus
}

const contentStyle = computed(() => ({
  ...props.style,
  'height': `${props.height}px`,
  '--top-notificiation-height': `${props.topNoticeHeight ?? 0}px`,
  '--top-notificiation-width': `${props.topNoticeWidth ?? 0}px`,
}))
</script>

<template>
  <div
    v-bind="$attrs"
    ref="contentRef"
    :class="clsx(contentPrefixCls, `${contentPrefixCls}-${getHeightStatus()}`, className)"
    :style="contentStyle"
  >
    <slot />
  </div>
</template>
