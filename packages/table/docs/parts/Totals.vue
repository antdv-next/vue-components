<script setup lang="ts">
import { SummaryCell, SummaryRow } from '../../src'

defineProps<{ data: readonly any[] }>()
</script>

<template>
  <SummaryRow>
    <SummaryCell :index="0">
      Total
    </SummaryCell>
    <SummaryCell :index="1" :col-span="7" align="right">
      {{ data.reduce((sum, record) => sum + record.age, 0) }}
    </SummaryCell>
  </SummaryRow>
</template>
