<script setup lang="ts">
import { shallowRef } from 'vue'
import { BaseInput } from '../src'
import Field from './Field.vue'

/** Uses `BaseInput` the way `TextArea` and `Mentions` are meant to. */
defineOptions({ inheritAttrs: false })
defineProps<{ value?: string, suffix?: string, addonAfter?: string, own?: string, hidden?: boolean }>()

const holder = shallowRef()
const field = shallowRef()
defineExpose({ holder, field })
</script>

<template>
  <BaseInput
    ref="holder"
    prefix-cls="p"
    v-bind="$attrs"
    :value="value"
    :suffix="suffix"
    :addon-after="addonAfter"
    :hidden="hidden"
    :class-names="{ variant: 'variant' }"
  >
    <template #input="{ inputProps }">
      <Field ref="field" class="own" v-bind="inputProps" :value="own ?? value" />
    </template>
  </BaseInput>
</template>
