<script setup lang="ts">
import type { PreviewConfig } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Image from '../src'
import { defaultIcons } from './assets/common'
import ImageInfo from './parts/ImageInfo.vue'
import Toolbar from './parts/Toolbar.vue'

const toolbarPreview: PreviewConfig = {
  icons: defaultIcons,
  actionsRender: (_, info) => createNode(Toolbar, () => ({ actions: info.actions })),
}

const infoPreview: PreviewConfig = {
  icons: defaultIcons,
  imageRender: (_, info) => createNode(ImageInfo, () => ({ image: info.image })),
  actionsRender: (_, info) => createNode(ImageInfo, () => ({ image: info.image })),
}
</script>

<template>
  <div>
    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      :preview="toolbarPreview"
    />

    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      width="200px"
      height="200px"
      alt="test"
      :preview="infoPreview"
    />
  </div>
</template>
