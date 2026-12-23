<script setup lang="ts">
import Mentions from '@v-c/mentions'
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import User from './parts/User.vue'

const names = ['Ada', 'Bob', 'Cem']
const count = shallowRef(3)
const getOptions = () => names.slice(0, count.value).map(name => ({ value: name, label: () => createNode(User, () => ({ name })) }))

// Next to the menu. To put that into another element, make it the slot of a component:
// `createNode(Wrapper, () => props, { default: () => menu })`
function popupRender(menu: any) {
  return [createNode(User, () => ({ name: `${count.value} users`, class: 'head' })), menu]
}
</script>

<template>
  <div>
    <Mentions class="custom" :options="getOptions()" :popup-render="popupRender" not-found-content="nobody" suffix="@" />
    <button type="button" class="less" @click="count = (count + 3) % 4">
      less
    </button>
  </div>
</template>
