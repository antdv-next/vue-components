<script setup lang="ts">
import { ref } from 'vue'
import Overflow from '../src'

const tags = ref(['one', 'two', 'three'])
const text = ref('')
const input = ref<HTMLInputElement>()

function add() {
  if (text.value && !tags.value.includes(text.value))
    tags.value = [...tags.value, text.value]
  text.value = ''
  input.value?.focus()
}
</script>

<template>
  <p>Enter adds a tag, and the input keeps the focus.</p>
  <div style="width: 320px; border: 1px solid #999">
    <Overflow :data="tags" :item-key="(tag: string) => tag" max-count="responsive">
      <template #item="{ item }">
        <span class="tag" style="display: block; margin: 2px; padding: 2px 6px; background: #eee">
          {{ item }}
          <button :aria-label="`remove ${item}`" @click="tags = tags.filter(tag => tag !== item)">×</button>
        </span>
      </template>
      <template #suffix>
        <input ref="input" v-model="text" style="width: 80px" placeholder="add" @keydown.enter="add">
      </template>
    </Overflow>
  </div>
</template>
