<script setup lang="ts">
import type { TextAreaProps } from '../src'
import { ref } from 'vue'
import Textarea from '../src'
import './assets/index.less'

const value = ref('')

function onChange(e: any) {
  const currentValue = (e.target as HTMLTextAreaElement).value
  console.log(currentValue)
  value.value = currentValue
}

const onResize: TextAreaProps['onResize'] = ({ width, height }) => {
  console.log(`size is changed, width:${width} height:${height}`)
}

const onPressEnter = () => console.log('enter key is pressed')
const onFocus = () => console.log('focus')
const onKeydown = () => console.log('onKeydown')
const onKeyup = () => console.log('onKeyup')
</script>

<template>
  <div>
    <Textarea
      prefix-cls="custom-textarea"
      :value="value"
      auto-focus
      @press-enter="onPressEnter"
      @resize="onResize"
      @change="onChange"
      @focus="onFocus"
      @keydown="onKeydown"
      @keyup="onKeyup"
    />
  </div>
</template>
