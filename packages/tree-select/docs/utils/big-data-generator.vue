<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { calcTotal, generateData } from './dataUtil'

const props = withDefaults(defineProps<{
  x?: number
  y?: number
  z?: number
}>(), { x: 20, y: 18, z: 1 })

const emit = defineEmits<{ gen: [data: any[]] }>()

const nums = ref<number>()

const x = ref(props.x)
const y = ref(props.y)
const z = ref(props.z)

function doGen() {
  emit('gen', generateData(x.value, y.value, z.value))
  nums.value = calcTotal(x.value, y.value, z.value)
}

function onGen(e: Event) {
  e.preventDefault()
  doGen()
}

function toNumber(e: Event) {
  return Number.parseInt((e.target as HTMLInputElement).value, 10)
}

onMounted(() => {
  doGen()
})
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <h2>big data generator</h2>
    <form @submit="onGen">
      <span :style="{ marginRight: '10px' }">
        x:
        <input
          type="number"
          min="1"
          required
          :style="{ width: '50px' }"
          :value="x"
          @input="(e) => x = toNumber(e)"
        >
      </span>
      <span :style="{ marginRight: '10px' }">
        y:
        <input
          type="number"
          min="1"
          required
          :style="{ width: '50px' }"
          :value="y"
          @input="(e) => y = toNumber(e)"
        >
      </span>
      <span :style="{ marginRight: '10px' }">
        z:
        <input
          type="number"
          min="1"
          required
          :style="{ width: '50px' }"
          :value="z"
          @input="(e) => z = toNumber(e)"
        >
      </span>
      <button type="submit">
        Generate
      </button>
      <p>
        total nodes:
        {{ nums ?? calcTotal(x, y, z) }}
      </p>
    </form>
    <p :style="{ fontSize: '12px' }">
      x：每一级下的节点总数。y：每级节点里有y个节点、存在子节点。z：树的level层级数（0表示一级）
    </p>
  </div>
</template>
