<script setup lang="ts">
import type { SizeChangerSelectProps } from '../size-changer'
import Pagination from '../../src'
import { getSizeChangerRender } from '../size-changer'

/** Everything else is passed on to `Pagination` as attributes. */
const props = defineProps<{ sizeChangerProps?: SizeChangerSelectProps }>()

const sizeChangerRender = getSizeChangerRender(() => props.sizeChangerProps)
</script>

<template>
  <Pagination :size-changer-render="sizeChangerRender" />
</template>
