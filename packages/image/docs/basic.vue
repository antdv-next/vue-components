<script setup lang="ts">
import Image from '../src'
import { defaultIcons } from './assets/common'

function onClick() {
  console.log('click')
}

function onOpenChange(open: boolean) {
  console.log('open', open)
}
</script>

<template>
  <div>
    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      style="margin-right: 24px"
      alt="basic"
      :preview="{
        icons: defaultIcons,
        onOpenChange,
        zIndex: 9999,
      }"
      @click="onClick"
    />

    <Image
      src="https://gw.alipayobjects.com/mdn/rms_08e378/afts/img/A*P0S-QIRUbsUAAAAAAAAAAABkARQnAQ"
      :width="200"
      style="margin-right: 24px"
      :preview="{ icons: defaultIcons, cover: 'Click to Preview' }"
    />
    <Image
      src="https://gw.alipayobjects.com/mdn/rms_08e378/afts/img/A*ngiJQaLQELEAAAAAAAAAAABkARQnAQ"
      :width="200"
      style="margin-right: 24px"
      :preview="{ icons: defaultIcons }"
    />
    <Image
      src="https://gw.alipayobjects.com/mdn/rms_08e378/afts/img/A*NZuwQp_vcIQAAAAAAAAAAABkARQnAQ"
      :width="200"
      :preview="{ icons: defaultIcons }"
    />

    <Image
      src="https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png"
      :width="200"
      :height="100"
      :preview="{ icons: defaultIcons }"
    />
  </div>
</template>
