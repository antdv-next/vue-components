<script setup lang="ts">
import Drawer from '@v-c/drawer'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Drawer
    v-for="(on, i) in rows"
    :key="i"
    :get-container="false"
    :auto-focus="false"
    :focus-trap="false"
    :width="on ? 200 : 100"
    open
  >
    content
  </Drawer>
</template>
