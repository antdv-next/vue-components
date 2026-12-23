<script setup lang="ts">
import Slider from '../../src'
import { createTooltipHandle } from './tooltipHandle'
import '../assets/bootstrap.less'

const props = defineProps<{
  tipFormatter?: (value: number) => string
  tipProps?: Record<string, any>
}>()

const handleRender = createTooltipHandle(() => ({ tipFormatter: props.tipFormatter, ...props.tipProps }))
</script>

<template>
  <Slider :handle-render="handleRender" />
</template>
