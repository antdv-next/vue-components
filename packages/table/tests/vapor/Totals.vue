<script setup lang="ts">
import { SummaryCell, SummaryRow } from '../../src'
import Counter from './Counter.vue'

defineProps<{ data: readonly any[] }>()
</script>

<template>
  <SummaryRow>
    <SummaryCell :index="0">
      <Counter label="total" />
    </SummaryCell>
    <SummaryCell :index="1" :col-span="2" align="right">
      {{ data.length }}
    </SummaryCell>
  </SummaryRow>
</template>
