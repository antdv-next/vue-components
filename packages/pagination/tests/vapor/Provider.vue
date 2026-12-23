<script setup lang="ts">
import { provide } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ is: any, text: string }>()
provide('text', props.text)
</script>

<template>
  <component :is="is" v-bind="$attrs" />
</template>
