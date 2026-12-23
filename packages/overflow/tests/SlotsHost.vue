<script setup lang="ts">
import { computed, ref } from 'vue'
import Overflow from '../src'

const props = defineProps<{
  data: any[]
  kind: 'item' | 'raw' | 'function' | 'none'
  itemKey?: any
  maxCount?: any
  prefix?: string
  onVisibleChange?: (count: number) => void
}>()

const Item = Overflow.Item
const overflow = ref()
const input = ref<HTMLInputElement>()
const shared = computed(() => ({ data: props.data, maxCount: props.maxCount, itemKey: props.itemKey, onVisibleChange: props.onVisibleChange }))
defineExpose({ overflow, input })
</script>

<template>
  <Overflow v-if="kind === 'item'" ref="overflow" v-bind="shared">
    <template v-if="prefix" #prefix>
      <i>{{ prefix }}</i>
    </template>
    <template #item="{ item, index }">
      <b :title="String(index)">{{ item.label }}</b>
    </template>
    <template #rest="{ omittedItems }">
      <u>{{ omittedItems.map(item => item.label).join() }}</u>
    </template>
    <template #suffix>
      <input ref="input" :value="data.length">
    </template>
    <em>end</em>
  </Overflow>
  <Overflow v-else-if="kind === 'raw'" ref="overflow" component="ul" v-bind="shared">
    <template #rawItem="{ item, index }">
      <Item component="li" class="raw" :title="String(index)" style="color: red">
        {{ item.label }}
      </Item>
    </template>
    <template #rawRest="{ omittedItems }">
      <Item component="li" class="raw-rest">
        {{ omittedItems.length }}
      </Item>
    </template>
  </Overflow>
  <Overflow v-else-if="kind === 'function'" ref="overflow" :prefix="prefix" :suffix="prefix" v-bind="shared">
    <template #renderItem="item">
      <b>{{ item }}</b>
    </template>
    <template #renderRest="omittedItems">
      <u>{{ omittedItems.length }}</u>
    </template>
  </Overflow>
  <Item v-else component="span" class="alone" title="t">
    alone
  </Item>
</template>
