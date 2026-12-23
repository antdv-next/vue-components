<script setup lang="ts">
import { ref } from 'vue'
import Cascader from '../src'
import { getOptions } from './parts/options'
import './assets/index.less'

const options = getOptions()
const labels = ref<string[]>([])
const link = ref(true)
</script>

<template>
  <label><input v-model="link" type="checkbox"> a link as the trigger</label>
  <p>
    <Cascader :options="options" @change="(_: any, path: any) => labels = path.map((option: any) => option.label)">
      <a v-if="link" href="#" @click.prevent>{{ labels.join(', ') || 'Pick a city' }}</a>
      <button v-else type="button">
        {{ labels.join(', ') || 'Pick a city' }}
      </button>
    </Cascader>
  </p>
</template>
