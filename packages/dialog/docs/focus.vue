<script setup lang="ts">
import { ref } from 'vue'
import Dialog from '../src'
import './assets/index.less'

const open = ref(false)
const focusTrap = ref(true)
const focusTriggerAfterClose = ref(true)
</script>

<template>
  <label><input v-model="focusTrap" type="checkbox"> focusTrap</label>
  <label><input v-model="focusTriggerAfterClose" type="checkbox"> focusTriggerAfterClose</label>
  <button type="button" class="open" @click="open = true">
    open
  </button>
  <Dialog
    :visible="open"
    animation="zoom"
    title="Tab stays inside"
    :focus-trap="focusTrap"
    :focus-trigger-after-close="focusTriggerAfterClose"
    @close="open = false"
  >
    <input class="first">
    <input class="last">
  </Dialog>
</template>
