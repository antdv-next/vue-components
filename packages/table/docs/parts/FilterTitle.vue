<script setup lang="ts">
defineProps<{ visible: boolean, filters: string[] }>()

const emit = defineEmits<{
  toggleVisible: []
  toggleFilter: [key: string]
  confirm: []
}>()
</script>

<template>
  <div :style="{ position: 'relative', display: 'inline-flex', gap: '8px' }">
    <span>title1</span>
    <a href="#" @click.prevent="emit('toggleVisible')">
      filter
    </a>
    <div
      v-if="visible"
      :style="{
        position: 'absolute',
        top: '100%',
        left: 0,
        marginTop: '4px',
        border: '1px solid #ccc',
        background: '#fff',
        padding: '8px',
        zIndex: 10,
        width: '160px',
        boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
      }"
    >
      <label v-for="key in ['1', '2', '3']" :key="key" :style="{ display: 'flex', gap: '8px', marginBottom: '4px' }">
        <input
          type="checkbox"
          :checked="filters.includes(key)"
          @change="emit('toggleFilter', key)"
        >
        <span>{{ key === '1' ? 'one' : key === '2' ? 'two' : 'three' }}</span>
      </label>
      <div :style="{ textAlign: 'right', marginTop: '8px' }">
        <button type="button" @click="emit('confirm')">
          确定
        </button>
      </div>
    </div>
  </div>
</template>
