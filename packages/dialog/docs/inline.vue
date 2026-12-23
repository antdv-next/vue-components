<script setup lang="ts">
import { Panel } from '../src'
import './assets/index.less'
</script>

<template>
  <Panel prefix-cls="vc-dialog" title="Panel" footer="Footer" visible :width="400">
    The panel without a dialog
  </Panel>
</template>
