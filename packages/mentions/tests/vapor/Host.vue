<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import Mentions from '../../src'
import Label from './Label.vue'

const props = defineProps<{ show: boolean, visible: boolean, suffix?: string, names: string[], onGone?: () => void }>()

const value = shallowRef('')
const selected = shallowRef('')
const mentions = shallowRef()
defineExpose({ mentions, value, selected })

const options = computed(() => props.names.map(name => ({ value: name, label: Label })))
</script>

<template>
  <Mentions
    v-if="show"
    v-show="visible"
    ref="mentions"
    :value="value"
    :suffix="suffix"
    :options="options"
    class="field"
    @change="value = $event"
    @select="selected = $event.value!"
  />
</template>
