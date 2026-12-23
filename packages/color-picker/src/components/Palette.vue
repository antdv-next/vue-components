<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{
  prefixCls?: string
}>()
</script>

<template>
  <div :class="`${prefixCls}-palette`" :style="[{ position: 'relative' }, $attrs.style as any]">
    <slot />
  </div>
</template>
