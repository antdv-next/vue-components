<script setup lang="ts">
import Case from 'bench:case'
import { nextTick, shallowRef } from 'vue'

const props = defineProps<{ count: number }>()

const show = shallowRef(false)
const rows = shallowRef(Array.from({ length: props.count }, (_, i) => i % 2 === 0))

/** Milliseconds until every change, one after the other, is rendered and laid out. */
async function time(change: (i: number) => void, times = 1) {
  const start = performance.now()
  for (let i = 0; i < times; i++) {
    change(i)
    await nextTick()
    // Some work is put off to a later microtask, like the alignment of a popup
    for (let j = 0; j < 8; j++)
      await null
    // eslint-disable-next-line ts/no-unused-expressions
    document.body.offsetHeight
  }
  return performance.now() - start
}

function median(values: number[]) {
  return values.sort((a, b) => a - b)[values.length >> 1]
}

/** Median of several batches: a single garbage collection outweighs a small one. */
async function batches(change: (i: number) => void) {
  const totals: number[] = []
  for (let i = 0; i < 5; i++)
    totals.push(await time(change, 20))
  return median(totals)
}

const html = () => document.querySelector('#app')!.innerHTML

async function run() {
  const first = await time(() => show.value = true)
  const mounts: number[] = []
  for (let i = 0; i < 7; i++) {
    await time(() => show.value = false)
    mounts.push(await time(() => show.value = true))
  }

  const before = html()
  await time(() => rows.value = rows.value.map(on => !on))
  if (!before || html() === before)
    throw new Error('The case renders nothing, or ignores `rows`.')

  return {
    first,
    // The first ones still warm up the engine.
    mount: median(mounts.slice(2)),
    all: await batches(() => rows.value = rows.value.map(on => !on)),
    one: await batches(i => rows.value = rows.value.map((on, j) => j === i ? !on : on)),
  }
}

;(globalThis as any).bench = { run }
</script>

<template>
  <div>
    <Case v-if="show" :rows="rows" />
  </div>
</template>
