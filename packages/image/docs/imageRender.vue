<script setup lang="ts">
import type { PreviewConfig } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Image from '../src'
import { defaultIcons } from './assets/common'
import Video from './parts/Video.vue'

const preview: PreviewConfig = {
  icons: defaultIcons,
  actionsRender: () => null,
  imageRender: () => createNode(Video, () => ({
    src: 'https://mdn.alipayobjects.com/huamei_iwk9zp/afts/file/A*uYT7SZwhJnUAAAAAAAAAAAAADgCCAQ',
  })),
}
</script>

<template>
  <div>
    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      :preview="preview"
    />
  </div>
</template>
