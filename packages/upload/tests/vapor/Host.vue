<script setup lang="ts">
import { shallowRef } from 'vue'
import Upload from '../../src'

defineProps<{ show: boolean, text: string, customRequest: any, onRef: (instance: any) => void }>()

const enters = shallowRef(0)
</script>

<template>
  <Upload v-if="show" :ref="onRef" :custom-request="customRequest" class="host" @mouseenter="enters += 1">
    <b>{{ text }}</b><i>{{ enters }}</i>
  </Upload>
</template>
