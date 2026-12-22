<script setup lang="ts">
import { QRCodeSVG } from '@v-c/qrcode'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <QRCodeSVG v-for="(on, i) in rows" :key="i" value="a" :fg-color="on ? 'red' : 'blue'" />
</template>
