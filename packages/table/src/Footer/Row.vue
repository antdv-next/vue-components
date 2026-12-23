<script setup lang="ts">
import type { FooterRowProps } from './interface'
import { callHandler } from '../utils/eventUtil'

defineOptions({ name: 'TableFooterRow' })

defineProps(['className', 'style', 'onClick']) as FooterRowProps
</script>

<template>
  <tr v-bind="{ class: className, style }" @click="callHandler(onClick, $event)">
    <slot />
  </tr>
</template>
