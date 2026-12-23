<script setup lang="ts">
import { Summary, SummaryCell, SummaryRow } from '../../src'

defineProps<{ onClick: (event: MouseEvent) => void }>()
</script>

<template>
  <Summary>
    <SummaryRow @click="onClick">
      <SummaryCell :index="0" />
      <SummaryCell :index="1">
        Summary
      </SummaryCell>
      <SummaryCell :index="3">
        Content
      </SummaryCell>
      <SummaryCell :index="11">
        Right
      </SummaryCell>
    </SummaryRow>
  </Summary>
</template>
