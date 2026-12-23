<script setup lang="ts">
import Forward from './Forward.vue'

defineProps<{ mode: string, show: boolean, tag?: string, onRoot?: (root: any) => void, onEnter: (el: Element, done: () => void) => void, onLeave: (el: Element, done: () => void) => void }>()
</script>

<template>
  <section>
    <Transition :css="false" @enter="onEnter" @leave="onLeave">
      <Forward v-if="mode === 'if' && show" :bind="{ class: 'open' }" :on-root="onRoot">
        <p v-if="tag !== 'b'" class="own" />
        <b v-else class="own" />
      </Forward>
      <Forward v-else-if="mode === 'show'" v-show="show" :bind="{ class: 'open' }">
        <p class="own" />
      </Forward>
    </Transition>
  </section>
</template>
