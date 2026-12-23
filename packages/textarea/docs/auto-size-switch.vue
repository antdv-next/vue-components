<script setup lang="ts">
import { ref } from 'vue'
import TextArea from '../src'

const autoSize = ref(true)
const text = ref('one\ntwo\nthree')
const size = ref('')
</script>

<template>
  <label><input v-model="autoSize" type="checkbox"> autoSize</label>
  <button type="button" @click="text += '\nmore'">
    add a line
  </button>
  <span>{{ size }}</span>
  <p>
    <TextArea
      :value="text"
      :auto-size="autoSize"
      @change="(e: any) => { text = e.target.value }"
      @resize="({ width, height }) => { size = `${width} x ${height}` }"
    />
  </p>
  <p><TextArea default-value="2 to 4 rows" :auto-size="{ minRows: 2, maxRows: 4 }" /></p>
</template>
