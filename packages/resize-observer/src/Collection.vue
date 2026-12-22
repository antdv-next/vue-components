<script setup lang="ts">
import type { CollectionProps, ResizeInfo, SizeInfo } from './interface'
import { inject, provide } from 'vue'
import { CollectionContext } from './context'

const props = defineProps<CollectionProps>()

let resizeId = 0
let resizeInfos: ResizeInfo[] = []
const onCollectionResize = inject(CollectionContext, undefined)

provide(CollectionContext, (size: SizeInfo, element: HTMLElement, data: any) => {
  resizeId += 1
  const currentId = resizeId
  resizeInfos.push({ size, element, data })
  Promise.resolve().then(() => {
    if (resizeId === currentId) {
      const infos = resizeInfos
      resizeInfos = []
      props.onBatchResize?.(infos)
    }
  })
  onCollectionResize?.(size, element, data)
})
</script>

<template>
  <slot />
</template>
