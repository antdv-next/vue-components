<script setup lang="ts">
import { toRef } from 'vue'
import Steps from '../../src'
import { useUnstableProvider } from '../../src/UnstableContext'

const props = defineProps<{ show: boolean, reverse: boolean }>()
useUnstableProvider({ railFollowPrevStatus: toRef(props, 'reverse') })
</script>

<template>
  <Steps v-if="show" :current="1" :items="[{ title: 'A' }, { title: 'B' }, { title: 'C' }]" />
</template>
