<script setup lang="ts">
import type { QRPropsSVG } from './interface'
import { computed } from 'vue'
import { useQRCode } from './hooks/useQRCode'
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_FRONT_COLOR,
  DEFAULT_LEVEL,
  DEFAULT_MINVERSION,
  DEFAULT_NEED_MARGIN,
  DEFAULT_SIZE,
  excavateModules,
  generatePath,
} from './utils'

defineOptions({ name: 'QRCodeSVG', inheritAttrs: false })

const props = withDefaults(defineProps<QRPropsSVG>(), {
  size: DEFAULT_SIZE,
  level: DEFAULT_LEVEL,
  bgColor: DEFAULT_BACKGROUND_COLOR,
  fgColor: DEFAULT_FRONT_COLOR,
  includeMargin: DEFAULT_NEED_MARGIN,
  minVersion: DEFAULT_MINVERSION,
  boostLevel: undefined,
})

const qrcode = useQRCode(props)

const image = computed(() => {
  const { margin, calculatedImageSettings: settings } = qrcode.value
  return settings && {
    ...settings,
    src: props.imageSettings!.src,
    x: settings.x + margin,
    y: settings.y + margin,
  }
})

const fgPath = computed(() => {
  const { margin, cells, calculatedImageSettings: settings } = qrcode.value
  return generatePath(settings?.excavation ? excavateModules(cells, settings.excavation) : cells, margin)
})
</script>

<template>
  <svg
    v-bind="$attrs"
    :height="size"
    :width="size"
    :viewBox="`0 0 ${qrcode.numCells} ${qrcode.numCells}`"
    role="img"
  >
    <title v-if="title">{{ title }}</title>
    <path
      :fill="bgColor"
      :d="`M0,0 h${qrcode.numCells}v${qrcode.numCells}H0z`"
      shape-rendering="crispEdges"
    />
    <path :fill="fgColor" :d="fgPath" shape-rendering="crispEdges" />
    <image
      v-if="image"
      :href="image.src"
      :height="image.h"
      :width="image.w"
      :x="image.x"
      :y="image.y"
      preserveAspectRatio="none"
      :opacity="image.opacity"
      :crossOrigin="image.crossOrigin"
    />
  </svg>
</template>
