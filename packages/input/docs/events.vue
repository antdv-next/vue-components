<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const logs = ref<string[]>([])
const composing = ref(false)

function log(text: string) {
  logs.value = [text, ...logs.value].slice(0, 10)
}
</script>

<template>
  <button type="button" @click="composing = !composing">
    changeOnComposing: {{ composing }}
  </button>
  <p>
    <Input
      prefix="@"
      placeholder="Type, also with an input method"
      :change-on-composing="composing"
      @change="(e: any) => log(`change ${e.target.value}`)"
      @press-enter="log('pressEnter')"
      @focus="log('focus')"
      @blur="log('blur')"
      @composition-start="log('compositionStart')"
      @composition-end="log('compositionEnd')"
    />
  </p>
  <ol>
    <li v-for="(item, i) in logs" :key="i">
      {{ item }}
    </li>
  </ol>
</template>
