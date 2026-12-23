<script setup lang="ts">
import type { ListRef } from '../../src'
import { ref } from 'vue'
import VirtualList from '../../src'
import CountedRow from './CountedRow.vue'

const props = withDefaults(defineProps<{
  data: { id: number }[]
  /** Read by the slot of a single row. */
  active?: number
  listStyle?: Record<string, any>
  scrollWidth?: number
  virtual?: boolean
  extraRender?: any
  /** Called whenever the slot renders a row. */
  onSlot: (id: number) => void
  /** Called whenever the component in the row renders. */
  onRender: (id: number) => void
}>(), { virtual: true })

const list = ref<ListRef>()

function content(id: number, index: number) {
  props.onSlot(id)
  return id === 2 ? `${index}:${props.active}` : index
}

defineExpose({ scrollTo: (arg: any) => list.value!.scrollTo(arg) })
</script>

<template>
  <VirtualList
    ref="list"
    :data="data"
    :height="100"
    :item-height="20"
    item-key="id"
    :style="listStyle"
    :scroll-width="scrollWidth"
    :virtual="virtual"
    :extra-render="extraRender"
  >
    <template #default="{ item, index }">
      <section :title="String(content(item.id, index))">
        <CountedRow :id="item.id" :on-render="onRender" />
      </section>
    </template>
  </VirtualList>
</template>
