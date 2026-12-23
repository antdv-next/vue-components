<script setup lang="ts">
import type { PreviewGroupProps } from '../src'
import Image from '../src'
import jpg1 from './assets/1.jpeg'
import jpg2 from './assets/2.jpeg'
import jpg3 from './assets/3.jpeg'
import { defaultIcons } from './assets/common'
import disabled from './assets/disabled.jpeg'

const preview: PreviewGroupProps['preview'] = {
  countRender: (current, total) => `第${current}张 / 总共${total}张`,
  onChange: (current, prev) =>
    console.log(`当前第${current}张，上一次第${prev === undefined ? '-' : prev}张`),
}
</script>

<template>
  <div>
    <Image.PreviewGroup :icons="defaultIcons" :preview="preview">
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg1" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :preview="false" :src="disabled" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg2" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg3" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" src="error" alt="error" />
      <Image :styles="{ root: { marginRight: '24px', width: '200px' } }" :src="jpg1" />
    </Image.PreviewGroup>
  </div>
</template>
