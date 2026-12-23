<script setup lang="ts">
import type { PrevNextProps } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'

defineOptions({ name: 'ImagePreviewPrevNext' })

const props = defineProps<PrevNextProps>()

const renderNode = useRenderNode()

const switchCls = computed(() => `${props.prefixCls}-switch`)

const prevDisabled = computed(() => props.current === 0)
const nextDisabled = computed(() => props.current === props.count - 1)

function onPrev() {
  if (!prevDisabled.value) {
    props.onActive(-1)
  }
}

function onNext() {
  if (!nextDisabled.value) {
    props.onActive(1)
  }
}
</script>

<template>
  <button
    type="button"
    :class="clsx(switchCls, `${switchCls}-prev`, prevDisabled && `${switchCls}-disabled`)"
    @click="onPrev"
  >
    <component :is="renderNode(icons.prev ?? icons.left)" />
  </button>
  <button
    type="button"
    :class="clsx(switchCls, `${switchCls}-next`, nextDisabled && `${switchCls}-disabled`)"
    @click="onNext"
  >
    <component :is="renderNode(icons.next ?? icons.right)" />
  </button>
</template>
