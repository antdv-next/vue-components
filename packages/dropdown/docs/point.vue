<script setup lang="ts">
import Dropdown from '../src'
import Options from './parts/Options.vue'
import './assets/index.less'
</script>

<template>
  <Dropdown :trigger="['contextMenu']" align-point>
    <div class="target" style="height: 200px; border: 1px dashed #000">
      Right click here
    </div>
    <template #overlay>
      <Options :items="['copy', 'paste']" />
    </template>
  </Dropdown>
</template>
