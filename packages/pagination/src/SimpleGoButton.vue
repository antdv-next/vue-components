<script setup lang="ts">
import type { VueNode } from '@v-c/util/dist/type'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** The button of the simple mode, which goes to the page in the input of the pager. */
defineProps<{
  prefixCls: string
  title?: string
  disabled?: boolean
  confirmText?: string
  goButton: VueNode
  onGo: (event: Event) => void
}>()

const renderNode = useRenderNode()
</script>

<template>
  <li :title="title" :class="`${prefixCls}-simple-pager`">
    <button v-if="goButton === true" type="button" :disabled="disabled" @click="onGo" @keyup="onGo">
      {{ confirmText }}
    </button>
    <span v-else @click="onGo" @keyup="onGo"><component :is="renderNode(goButton)" /></span>
  </li>
</template>
