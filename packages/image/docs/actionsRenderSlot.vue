<script setup lang="ts">
import Image from '../src'
import { defaultIcons } from './assets/common'
import Toolbar from './parts/Toolbar.vue'
</script>

<template>
  <div>
    <Image.PreviewGroup :preview="{ icons: defaultIcons }">
      <Image
        src="https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg"
        width="200px"
        height="200px"
        alt="test1"
      />
      <Image
        src="https://gw.alipayobjects.com/zos/antfincdn/aPkFc8Sj7n/method-draw-image.svg"
        width="200px"
        height="200px"
        alt="test2"
      />
      <template #actions="{ actions }">
        <Toolbar :actions="actions" />
      </template>
    </Image.PreviewGroup>
  </div>
</template>
