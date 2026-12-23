<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const upper = ref('ABC')
const digits = ref('123')
const lazy = ref('lazy')
const type = ref('text')
</script>

<template>
  <p>
    Uppercase: <Input :value="upper" @change="(e: any) => upper = e.target.value.toUpperCase()" /> {{ upper }}
  </p>
  <p>
    Digits only: <Input :value="digits" @change="(e: any) => digits = e.target.value.replace(/\D/g, '')" /> {{ digits }}
  </p>
  <p>
    Never changes: <Input value="fixed" />
  </p>
  <p>
    Lazy, on blur or Enter: <Input :value="lazy" :value-modifiers="{ lazy: true }" @change="(e: any) => lazy = e.target.value.trim()" /> {{ lazy }}
  </p>
  <p>
    Uncontrolled: <Input default-value="secret" :type="type" />
    <button type="button" @click="type = type === 'text' ? 'password' : 'text'">
      type: {{ type }}
    </button>
  </p>
</template>
