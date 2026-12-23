<script setup lang="ts">
import { SummaryCell, SummaryRow } from '../../src'
</script>

<template>
  <SummaryRow>
    <SummaryCell :index="0" />
    <SummaryCell :index="1" :col-span="2">
      Summary
    </SummaryCell>
    <SummaryCell :index="3" :col-span="8">
      Content
    </SummaryCell>
    <SummaryCell :index="11" :col-span="2">
      Right
    </SummaryCell>
  </SummaryRow>
</template>
