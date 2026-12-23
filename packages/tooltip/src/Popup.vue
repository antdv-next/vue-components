<script setup lang="ts">
import type { ContentProps } from './interface'
import { clsx } from '@v-c/util'

defineOptions({ name: 'VCPopup', inheritAttrs: false })

defineProps<ContentProps>()

/** The slot may have nothing but a comment, which stays there. */
const emptyNode = null
</script>

<template>
  <div
    :id="id"
    :class="clsx(`${prefixCls}-container`, classNames?.container, className)"
    :style="{ ...styles?.container, ...style }"
    role="tooltip"
    v-bind="$attrs"
  >
    <slot>
      <component :is="emptyNode" />
    </slot>
  </div>
</template>
