<script setup lang="ts">
import Input from '../src'
import './assets/index.less'
</script>

<template>
  <div>
    <Input prefix-cls="vc-input" addon-before="https://" />
    <br>
    <br>
    <Input prefix-cls="vc-input" addon-after="MB" />
  </div>
</template>
