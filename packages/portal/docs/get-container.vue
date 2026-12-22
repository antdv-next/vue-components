<script setup lang="ts">
import Portal from '@v-c/portal'
import { shallowRef } from 'vue'
import Bamboo from './Bamboo.vue'

const divRef = shallowRef()
function getContainer() {
  return divRef.value
}
</script>

<template>
  <div ref="divRef" class="holder" style="min-height: 10px;border: 1px solid blue;">
    <Portal open :get-container="getContainer">
      <Bamboo />
    </Portal>
  </div>
</template>

<style scoped>

</style>
