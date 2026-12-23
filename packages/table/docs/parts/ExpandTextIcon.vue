<script setup lang="ts">
import type { RenderExpandIconProps } from '../../src/interface'

defineProps<RenderExpandIconProps<any>>()
</script>

<template>
  <a
    class="expand-row-icon"
    :style="{ color: 'blue', cursor: 'pointer' }"
    @click="onExpand(record, $event)"
  >
    <template v-if="expanded">&#8679; collapse</template>
    <template v-else>&#8681; expand</template>
  </a>
</template>
