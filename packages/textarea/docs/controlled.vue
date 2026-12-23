<script setup lang="ts">
import { ref } from 'vue'
import TextArea from '../src'

const value = ref('Only upper case')
const draft = ref('')
const log = ref('')

function onChange(e: any) {
  value.value = e.target.value.toUpperCase()
}
</script>

<template>
  <p>
    <TextArea
      :value="value"
      :rows="3"
      @change="onChange"
      @press-enter="log = 'enter'"
      @focus="log = 'focus'"
      @blur="log = 'blur'"
    />
  </p>
  <p>{{ value }} {{ log }}</p>
  <p><TextArea placeholder="lazy" :value-modifiers="{ lazy: true }" @change="(e: any) => { draft = e.target.value }" /></p>
  <p>{{ draft }}</p>
</template>
