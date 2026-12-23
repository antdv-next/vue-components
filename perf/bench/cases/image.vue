<script setup lang="ts">
import Image from '@v-c/image'

defineProps<{ rows: boolean[] }>()

const src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='
</script>

<template>
  <Image
    v-for="(on, i) in rows"
    :key="i"
    :src="src"
    :width="on ? 40 : 20"
    :alt="on ? 'on' : 'off'"
    :preview="on ? { cover: 'on' } : { cover: 'off' }"
  />
</template>
