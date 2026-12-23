<script setup lang="ts">
import type { StageMessage } from '../stage/variants'
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{
  /** Path the stage is served under, which decides the rendering mode. */
  base: string
  label: string
  story: string
  variant: number
}>()
const emit = defineEmits<{ variants: [titles: string[]] }>()

const frame = ref<HTMLIFrameElement>()
const error = ref<string>()
const notice = ref<string>()
const src = computed(() => `${props.base}stage.html?${new URLSearchParams({ story: props.story, variant: `${props.variant}` })}`)

watch(src, () => {
  error.value = undefined
  notice.value = undefined
})

function onMessage(event: MessageEvent<StageMessage>) {
  if (event.source !== frame.value?.contentWindow || event.data?.type !== 'v-c:stage')
    return
  // Later reports about warnings do not take back an error
  error.value = event.data.error ?? error.value
  notice.value = event.data.notice
  if (event.data.variants.length)
    emit('variants', event.data.variants)
}
window.addEventListener('message', onMessage)
onBeforeUnmount(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <section class="stage">
    <h2 class="label">
      {{ label }}
      <a :href="src" target="_blank">Open</a>
    </h2>
    <p v-if="error" class="error" role="alert">
      {{ error }}
    </p>
    <p v-if="notice" class="notice" role="status">
      {{ notice }}
    </p>
    <!-- A new element per story keeps the frames out of the browser history. -->
    <iframe :key="src" ref="frame" :src="src" :title="label" />
  </section>
</template>

<style scoped>
.stage {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.stage + .stage {
  border-left: 1px solid #e4e7eb;
}
.label {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 8px 16px;
  color: #59636e;
  font-size: 12px;
  font-weight: 500;
}
.label a {
  color: #0958d9;
}
.error {
  margin: 0 16px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #fff1f0;
  color: #a8071a;
  overflow-wrap: anywhere;
}
.notice {
  margin: 0 16px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #fff8e1;
  color: #7a4d00;
}
iframe {
  flex: 1;
  width: 100%;
  border: 0;
}
</style>
