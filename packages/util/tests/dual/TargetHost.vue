<script setup lang="ts">
import Child from './Child.vue'
import Forward from './Forward.vue'
import InnerInput from './InnerInput.vue'

const props = defineProps<{
  kind: string
  tag?: string
  own?: string
  bind?: Record<string, any>
  onRoot?: (root: any, key: PropertyKey, exposed?: any) => void
  onOwnClick?: () => void
}>()
</script>

<template>
  <section>
    <Forward :bind="props.bind" :on-root="onRoot">
      <button v-if="kind === 'button'" :class="own" style="color: red" title="mine" @click="onOwnClick?.()" />
      <Child v-else-if="kind === 'component'" :tag="tag" />
      <InnerInput v-else-if="kind === 'input'" />
      <i v-else-if="kind === 'i'" />
    </Forward>
  </section>
</template>
