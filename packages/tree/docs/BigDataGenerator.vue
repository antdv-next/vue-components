<script setup lang="ts">
import type { DemoDataNode } from './utils/dataUtil'
import { onMounted, ref } from 'vue'
import { calcTotal, generateData } from './utils/dataUtil'

const props = withDefaults(defineProps<{ x?: number, y?: number, z?: number }>(), { x: 20, y: 18, z: 1 })
const emit = defineEmits<{ gen: [data: DemoDataNode[]] }>()

const nums = ref<number>()
const xValue = ref(props.x)
const yValue = ref(props.y)
const zValue = ref(props.z)

function onGen() {
  emit('gen', generateData(xValue.value, yValue.value, zValue.value))
  nums.value = calcTotal(xValue.value, yValue.value, zValue.value)
}

onMounted(() => {
  emit('gen', generateData(xValue.value, yValue.value, zValue.value))
})
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <h2>big data generator</h2>
    <form @submit.prevent="onGen">
      <label :style="{ marginRight: '10px' }">
        x:
        <input v-model.number="xValue" type="number" min="1" required :style="{ width: '60px' }">
      </label>
      <label :style="{ marginRight: '10px' }">
        y:
        <input v-model.number="yValue" type="number" min="0" required :style="{ width: '60px' }">
      </label>
      <label :style="{ marginRight: '10px' }">
        z:
        <input v-model.number="zValue" type="number" min="0" required :style="{ width: '60px' }">
      </label>
      <button type="submit">
        Generate
      </button>
      <p>total nodes:{{ nums ?? calcTotal(x, y, z) }}</p>
    </form>
    <p :style="{ fontSize: '12px' }">
      x：每一级下的节点总数。y：每级节点里有y个节点、存在子节点。z：树的level层级数（0表示一级）
    </p>
  </div>
</template>
