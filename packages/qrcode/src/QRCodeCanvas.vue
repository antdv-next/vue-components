<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { QRPropsCanvas } from './interface'
import { computed, shallowRef, watch, watchEffect } from 'vue'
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
  isSupportPath2d,
} from './utils'

defineOptions({ name: 'QRCodeCanvas', inheritAttrs: false })

const props = withDefaults(defineProps<QRPropsCanvas>(), {
  size: DEFAULT_SIZE,
  level: DEFAULT_LEVEL,
  bgColor: DEFAULT_BACKGROUND_COLOR,
  fgColor: DEFAULT_FRONT_COLOR,
  includeMargin: DEFAULT_NEED_MARGIN,
  minVersion: DEFAULT_MINVERSION,
  boostLevel: undefined,
})

const imgSrc = computed(() => props.imageSettings?.src)
const canvasRef = shallowRef<HTMLCanvasElement | null>(null)
const imageRef = shallowRef<HTMLImageElement | null>(null)
const isImgLoaded = shallowRef(false)
// When it is not set, the image is tainted and the canvas cannot be exported
const crossOrigin = shallowRef<string>()

const qrcode = useQRCode(props)

watchEffect(() => {
  const { size, bgColor, fgColor } = props
  const { margin, cells, numCells, calculatedImageSettings } = qrcode.value
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx)
    return

  let cellsToDraw = cells
  const image = imageRef.value
  const haveImageToRender = isImgLoaded.value
    && calculatedImageSettings != null
    && image != null
    && image.complete
    && image.naturalHeight !== 0
    && image.naturalWidth !== 0

  if (haveImageToRender && calculatedImageSettings.excavation != null)
    cellsToDraw = excavateModules(cells, calculatedImageSettings.excavation)

  // We're going to scale this so that the number of drawable units
  // matches the number of cells. This avoids rounding issues, but does
  // result in some potentially unwanted single pixel issues between
  // blocks, only in environments that don't support Path2D.
  const pixelRatio = window.devicePixelRatio || 1
  canvas.height = canvas.width = size * pixelRatio
  const scale = (size / numCells) * pixelRatio
  ctx.scale(scale, scale)

  // Draw solid background, only paint dark modules.
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, numCells, numCells)

  ctx.fillStyle = fgColor
  if (isSupportPath2d) {
    ctx.fill(new Path2D(generatePath(cellsToDraw, margin)))
  }
  else {
    cells.forEach((row, rdx) => {
      row.forEach((cell, cdx) => {
        if (cell)
          ctx.fillRect(cdx + margin, rdx + margin, 1, 1)
      })
    })
  }

  if (calculatedImageSettings)
    ctx.globalAlpha = calculatedImageSettings.opacity

  if (haveImageToRender) {
    ctx.drawImage(
      image,
      calculatedImageSettings.x + margin,
      calculatedImageSettings.y + margin,
      calculatedImageSettings.w,
      calculatedImageSettings.h,
    )
  }
  crossOrigin.value = calculatedImageSettings?.crossOrigin
}, { flush: 'post' })

watch(imgSrc, () => {
  isImgLoaded.value = false
})

defineExpose({
  toDataURL: (type?: string, quality?: any) => canvasRef.value?.toDataURL(type, quality),
})
</script>

<template>
  <canvas
    v-bind="$attrs"
    ref="canvasRef"
    :style="[{ height: `${size}px`, width: `${size}px` }, $attrs.style as CSSProperties]"
    role="img"
    :title="title"
    :height="size"
    :width="size"
  />
  <img
    v-if="imgSrc != null"
    :key="imgSrc"
    ref="imageRef"
    :src="imgSrc"
    style="display: none"
    :crossorigin="crossOrigin as any"
    alt="QR-Code"
    @load="isImgLoaded = true"
  >
</template>
