<script setup lang="ts">
import Listy from '@v-c/listy'

defineProps<{ rows: boolean[] }>()

const items = Array.from({ length: 20 }, (_, id) => ({ id, group: id >> 2 }))
const group = { key: (item: any) => item.group, title: (key: any) => String(key) }
const itemRender = (item: any) => String(item.id)
</script>

<template>
  <Listy
    v-for="(on, i) in rows"
    :key="i"
    :items="items"
    row-key="id"
    :height="60"
    :item-height="20"
    :group="group"
    sticky
    :item-render="itemRender"
    :direction="on ? 'rtl' : 'ltr'"
  />
</template>
