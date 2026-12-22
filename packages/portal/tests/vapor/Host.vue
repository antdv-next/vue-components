<script setup lang="ts">
import type { PortalProps } from '../../src'
import { shallowRef } from 'vue'
import Portal from '../../src'

defineProps<PortalProps & { other?: boolean }>()

const portal = shallowRef()
defineExpose({ portal })
</script>

<template>
  <div class="host">
    <Portal ref="portal" :open="open" :get-container="getContainer" :auto-lock="autoLock" @esc="onEsc">
      <b v-if="other" class="child" />
      <p v-else class="child">
        <Portal :open="open">
          <i class="inner" />
        </Portal>
      </p>
    </Portal>
  </div>
</template>
