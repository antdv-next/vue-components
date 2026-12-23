<script setup lang="ts">
import type { ListyClassNames, ListyStyles } from '../src/interface'
import { ref } from 'vue'
import Listy from '../src'

const GROUPS = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'infra', label: 'Infrastructure' },
  { id: 'mobile', label: 'Mobile' },
]

interface Task {
  id: string
  name: string
  groupId: string
}

const items: Task[] = GROUPS.flatMap(group =>
  Array.from({ length: 8 }, (_, index) => ({
    id: `${group.id}-${index}`,
    name: `${group.label} task #${index + 1}`,
    groupId: group.id,
  })),
)

// The `classNames` and `styles` props share the same semantic slots:
// `root`, `item`, and `groupHeader` (including the sticky clone).
const classNames: ListyClassNames = {
  root: 'listy-semantic-root',
  groupHeader: 'listy-semantic-header',
  item: 'listy-semantic-item',
}

const styles: ListyStyles = {
  root: { borderRadius: 10 },
  groupHeader: { letterSpacing: 0.5 },
  item: { transition: 'background 0.15s ease' },
}

const virtual = ref(true)

const itemRender = (item: Task) => item.name

const group = {
  key: (item: Task) => item.groupId,
  title: (groupKey: any) =>
    GROUPS.find(group => group.id === groupKey)?.label ?? groupKey,
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <label :style="{ display: 'flex', alignItems: 'center', gap: '6px' }">
      <input v-model="virtual" type="checkbox">
      virtual — the same classNames / styles apply in both render modes
    </label>
    <Listy
      :height="360"
      :item-height="40"
      :items="items"
      row-key="id"
      sticky
      :virtual="virtual"
      :class-names="classNames"
      :styles="styles"
      :item-render="itemRender"
      :group="group"
    />
  </div>
</template>

<style>
.listy-semantic-root {
  border: 1px solid #e5e7eb;
  overflow: hidden;
  background: #fff;
  font-family: system-ui, sans-serif;
}
.listy-semantic-header {
  padding: 10px 16px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
}
.listy-semantic-item {
  padding: 0 16px;
  line-height: 40px;
  border-bottom: 1px solid #f3f4f6;
}
.listy-semantic-item:hover {
  background: #f5f3ff;
}
</style>
