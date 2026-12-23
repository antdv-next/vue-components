<script setup lang="ts">
import Portal from '@v-c/portal'

const getContainer = () => document.body
</script>

<template>
  <Portal open :get-container="getContainer">
    <div style="position: fixed; top: 0; right: 0; background: red; z-index: 999">
      PortalNode
    </div>
  </Portal>
</template>
