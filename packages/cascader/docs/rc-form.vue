<script setup lang="ts">
import { ref } from 'vue'
import CascaderInput from './parts/CascaderInput.vue'
import './assets/index.less'

const addressOptions = [
  {
    label: '福建',
    value: 'fj',
    children: [
      {
        label: '福州',
        value: 'fuzhou',
        children: [
          {
            label: '马尾',
            value: 'mawei',
          },
        ],
      },
      {
        label: '泉州',
        value: 'quanzhou',
      },
    ],
  },
  {
    label: '浙江',
    value: 'zj',
    children: [
      {
        label: '杭州',
        value: 'hangzhou',
        children: [
          {
            label: '余杭',
            value: 'yuhang',
          },
        ],
      },
    ],
  },
  {
    label: '北京',
    value: 'bj',
    children: [
      {
        label: '朝阳区',
        value: 'chaoyang',
      },
      {
        label: '海淀区',
        value: 'haidian',
      },
    ],
  },
]

const value = ref<string[]>([])
const error = ref('')

function validate() {
  if (!value.value?.length) {
    error.value = 'cascader 需要必填'
    return false
  }
  error.value = ''
  return true
}

function onChange(nextValue: string[]) {
  value.value = nextValue
  if (error.value) {
    validate()
  }
}

function onSubmit(e: Event) {
  e.preventDefault()
  if (!validate()) {
    return
  }
  console.log('values', { address: value.value })
}

function onReset() {
  value.value = []
  error.value = ''
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <form @submit="onSubmit">
      <p>
        <CascaderInput
          placeholder="please select address"
          :options="addressOptions"
          :value="value"
          @change="onChange"
        />
        <!-- Not a <div>, which HTML does not allow in a <p> -->
        <span :style="{ display: 'block', color: '#f50' }">{{ error }}</span>
      </p>
      <p>
        <button type="button" @click="onReset">
          reset
        </button>&nbsp;<button type="submit">
          submit
        </button>
      </p>
    </form>
  </div>
</template>
