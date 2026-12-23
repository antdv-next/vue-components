<script setup lang="ts">
import Mentions from '@v-c/mentions'
import { shallowRef } from 'vue'

const options = [{ value: 'light', label: 'Light' }, { value: 'bamboo', label: 'Bamboo' }]

const value = shallowRef('hello @')
const suffix = shallowRef<string>()
const field = shallowRef()
</script>

<template>
  <div>
    <Mentions
      ref="field"
      :value="value"
      :options="options"
      :suffix="suffix"
      allow-clear
      @change="value = $event"
    />
    <p class="value">
      {{ value }}
    </p>
    <button type="button" class="set" @click="value = 'set @l'">
      set
    </button>
    <button type="button" class="suffix" @click="suffix = suffix ? undefined : 'S'">
      suffix
    </button>
    <button type="button" class="focus" @click="field.focus()">
      focus
    </button>
  </div>
</template>
