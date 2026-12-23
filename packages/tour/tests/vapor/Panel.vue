<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ panel: Record<string, any>, onGone?: () => void }>()

const count = ref(0)
onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <div class="own" @mouseenter="count++">
    {{ `${panel.current}/${panel.total} ${panel.title} ${panel.cover} ${count}` }}
    <button class="next" @click="panel.onNext()" />
  </div>
</template>
