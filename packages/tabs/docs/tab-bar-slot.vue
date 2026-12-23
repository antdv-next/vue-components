<script setup lang="ts">
import { ref } from 'vue'
import Tabs from '../src'
import '../assets/index.less'

const sticky = ref(true)
const keys = ref(['a', 'b', 'c', 'd'])

function move(index: number, offset: number) {
  const list = [...keys.value]
  list.splice(index + offset, 0, ...list.splice(index, 1))
  keys.value = list
}
</script>

<template>
  <p><label><input v-model="sticky" type="checkbox"> own background</label></p>
  <div style="max-width: 560px">
    <Tabs :items="keys.map(key => ({ key, label: `Tab ${key}`, children: `Content ${key}` }))">
      <template #renderTabBar="{ props: barProps, TabNavListComponent }">
        <div class="bar" :style="{ background: sticky ? 'lavender' : undefined }">
          <component :is="TabNavListComponent" v-bind="barProps">
            <template #tab="{ node, tab, index }">
              <div class="movable" style="display: flex; align-items: center">
                <button v-if="index > 0" type="button" :title="`Move ${tab.key} back`" @click="move(index, -1)">
                  ‹
                </button>
                <component :is="node" />
              </div>
            </template>
          </component>
        </div>
      </template>
    </Tabs>
  </div>
</template>
