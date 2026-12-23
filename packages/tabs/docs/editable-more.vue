<script setup lang="ts">
import type { EditableConfig, Tab } from '../src'
import { ref } from 'vue'
import Tabs from '../src'
import '../assets/index.less'

let count = 8
const items = ref<Tab[]>(Array.from({ length: count }, (_, i) => ({
  key: `${i}`,
  label: `Tab ${i}`,
  children: `Content ${i}`,
  closable: i !== 1,
  disabled: i === 5,
})))
const log = ref('')

const editable: EditableConfig = {
  onEdit: (type, { key }) => {
    log.value = `${type} ${key ?? ''}`
    if (type === 'add') {
      const added = `${count++}`
      items.value = [...items.value, { key: added, label: `Tab ${added}`, children: `Content ${added}` }]
    }
    else {
      items.value = items.value.filter(item => item.key !== key)
    }
  },
}
</script>

<template>
  <div style="max-width: 420px">
    <Tabs :items="items" :editable="editable" :more="{ trigger: ['click'] }" />
  </div>
  <p class="log">
    {{ log }}
  </p>
</template>
