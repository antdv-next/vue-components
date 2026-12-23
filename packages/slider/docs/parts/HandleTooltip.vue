<script setup lang="ts">
import Tooltip from '@v-c/tooltip'
import raf from '@v-c/util/dist/raf'
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{
  value: number
  visible: boolean
  tipFormatter?: (value: number) => string
}>(), {
  tipFormatter: (val: number) => `${val} %`,
})

const tooltipRef = ref<InstanceType<typeof Tooltip>>()
const rafRef = ref<number | null>(null)

function cancelKeepAlign() {
  if (rafRef.value !== null) {
    raf.cancel(rafRef.value)
    rafRef.value = null
  }
}

function keepAlign() {
  cancelKeepAlign()
  rafRef.value = raf(() => {
    tooltipRef.value?.forceAlign()
  })
}

watch(
  [() => props.visible, () => props.value],
  ([visible], _prev, onCleanup) => {
    if (visible) {
      keepAlign()
    }
    else {
      cancelKeepAlign()
    }

    onCleanup(() => {
      cancelKeepAlign()
    })
  },
  { immediate: true },
)
</script>

<template>
  <Tooltip
    ref="tooltipRef"
    placement="top"
    :overlay-inner-style="{ minHeight: 'auto' }"
    :visible="visible"
    :overlay="tipFormatter(value)"
  >
    <slot />
  </Tooltip>
</template>
