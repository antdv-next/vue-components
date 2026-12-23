<script setup lang="ts">
import { computed, useSlots } from 'vue'
import { useSlotData } from '../../src/hooks/useSlotData'
import useSlotSource from '../../src/hooks/useSlotSource'

defineProps<{ label?: string }>()
const slots = useSlots() as any
const { data, activate } = useSlotData<{ value: string }>(slots, () => [])
const source = useSlotSource(slots)
const size = computed(() => source.value === undefined ? data.value.length : -1)
activate()
</script>

<template>
  <p>{{ label }}{{ size }}</p>
</template>
