<script setup lang="ts">
import { onMounted, shallowRef, version } from 'vue'

const divRef = shallowRef<HTMLElement>()

onMounted(() => {
  const path: Element[] = []
  for (let cur: HTMLElement | null | undefined = divRef.value; cur; cur = cur.parentElement)
    path.push(cur)
  console.log('Path:', path)
})
</script>

<template>
  <pre ref="divRef" style="border: 1px solid red;"><p>Hello Child {{ version }}</p></pre>
</template>
