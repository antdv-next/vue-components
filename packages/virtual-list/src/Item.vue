<script setup lang="ts">
import type { ListRow } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useSlotTarget } from '@v-c/util/dist/SlotTarget'

/**
 * A row in the Virtual DOM. It is given the slot as a prop: with one of its own it
 * would render again whenever the list does. Vapor needs no component for this.
 */
defineOptions({ name: 'Item' })

const props = defineProps<{
  row: ListRow
  renderRow: (row: ListRow) => any
  setRef: (item: any, element: HTMLElement | null) => void
}>()

const renderNode = useRenderNode()
const renderTarget = useSlotTarget(element => props.setRef(props.row.item, element))!
</script>

<template>
  <component :is="renderNode(renderTarget(() => renderRow(row)))" />
</template>
