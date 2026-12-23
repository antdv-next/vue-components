<script setup lang="ts">
import type { MeasureRowProps } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useInjectTableContext } from '../context/TableContext'
import MeasureRowContent from './MeasureRowContent.vue'

defineOptions({ name: 'TableMeasureRow' })

const props = defineProps<MeasureRowProps>()

const { measureRowRender } = useInjectTableContext()
const renderNode = useRenderNode()

function renderRow() {
  return measureRowRender!(createNode(MeasureRowContent, () => ({ ...props })))
}
</script>

<template>
  <component :is="renderNode(renderRow)" v-if="typeof measureRowRender === 'function'" />
  <MeasureRowContent v-else v-bind="props" />
</template>
