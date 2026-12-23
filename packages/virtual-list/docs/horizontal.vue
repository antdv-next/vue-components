<script setup lang="ts">
import type { ListRef, ScrollInfo } from '../src'
import { computed, reactive, ref } from 'vue'
import VirtualList from '../src'

const data = Array.from({ length: 1000 }, (_, id) => ({ id }))

const rtl = ref(false)
const scrollWidth = ref<number | undefined>(1200)
const info = ref<ScrollInfo>({ x: 0, y: 0 })
const visible = ref('')
const listRef = ref<ListRef>()

/** The rows that were rendered since the last reset: a scroll adds only the new ones. */
const counter = reactive({ renders: 0 })
let renders = 0

function count(id: number) {
  renders += 1
  return id
}

function showRenders() {
  counter.renders = renders
  renders = 0
}

const direction = computed(() => rtl.value ? 'rtl' : 'ltr')

function extraRender({ start, end, offsetX, scrollTop }: { start: number, end: number, offsetX: number, scrollTop: number }) {
  return `extra: ${start}-${end}, ${offsetX}/${scrollTop}`
}

function onVisibleChange(list: { id: number }[]) {
  visible.value = `${list[0]?.id}-${list[list.length - 1]?.id}`
}
</script>

<template>
  <div>
    <h2>Horizontal scroll, extra content and row renders</h2>
    <p>
      <label><input v-model="rtl" type="checkbox"> RTL</label>
      <button type="button" @click="scrollWidth = scrollWidth ? undefined : 1200">
        scrollWidth: {{ scrollWidth ?? 'none' }}
      </button>
      <button type="button" @click="listRef?.scrollTo({ left: 200, top: 1000 })">
        Scroll to 200 / 1000
      </button>
      <button type="button" @click="showRenders">
        Rows rendered since the last click: {{ counter.renders }}
      </button>
    </p>
    <p>scroll: {{ info.x }} / {{ info.y }}, visible: {{ visible }}</p>

    <VirtualList
      ref="listRef"
      :data="data"
      :height="200"
      :item-height="30"
      item-key="id"
      :scroll-width="scrollWidth"
      :direction="direction"
      :extra-render="extraRender"
      :styles="{ verticalScrollBarThumb: { background: 'tomato' }, horizontalScrollBarThumb: { background: 'teal' } }"
      :style="{ width: '400px', border: '1px solid red' }"
      @virtual-scroll="info = $event"
      @visible-change="onVisibleChange"
    >
      <template #default="{ item, index, style }">
        <div :style="[style, { height: '30px', background: index % 2 ? '#eee' : 'white', whiteSpace: 'nowrap' }]">
          {{ count(item.id) }} {{ '- a long row '.repeat(12) }}
        </div>
      </template>
    </VirtualList>
  </div>
</template>
