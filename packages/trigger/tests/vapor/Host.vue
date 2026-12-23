<script setup lang="ts">
import type { TriggerProps } from '../../src'
import { shallowRef } from 'vue'
import Trigger from '../../src'
import Counter from './Counter.vue'
import Target from './Target.vue'

defineProps<{
  options: TriggerProps
  target?: 'button' | 'input' | 'component' | 'slot'
  /** Fills the `popup` slot */
  text?: string
  nested?: TriggerProps
  gone?: boolean
  onGone?: () => void
  onClick?: () => void
}>()

const trigger = shallowRef()
const nestedTrigger = shallowRef()
defineExpose({ trigger, nestedTrigger })
</script>

<template>
  <template v-if="gone" />
  <Trigger v-else-if="target === 'slot'" ref="trigger" v-bind="options">
    <template #target="{ open, bind, setRef }">
      <button :ref="setRef" class="target" :data-open="open" v-bind="bind" />
    </template>
  </Trigger>
  <Trigger v-else ref="trigger" v-bind="options" @click="onClick">
    <template #default="{ open }">
      <Target v-if="target === 'component'" class="target" :data-open="open" />
      <input v-else-if="target === 'input'" class="target" :data-open="open">
      <button v-else class="target" :data-open="open" @click="onClick?.()" />
    </template>
    <template v-if="text !== undefined || nested" #popup>
      <Counter :label="text" @gone="onGone" />
      <Trigger v-if="nested" ref="nestedTrigger" v-bind="nested">
        <button class="nested" />
      </Trigger>
    </template>
  </Trigger>
</template>
