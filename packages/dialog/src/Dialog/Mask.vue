<script setup lang="ts">
import type { CSSProperties, HTMLAttributes } from 'vue'
import { clsx } from '@v-c/util'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed } from 'vue'

export interface MaskProps {
  prefixCls: string
  visible: boolean
  motionName?: string
  style?: CSSProperties
  maskProps?: HTMLAttributes
  className?: string
}

defineOptions({ name: 'Mask' })

const props = defineProps<MaskProps>()

const transitionProps = computed(() => getTransitionProps(props.motionName))
const shown = useAfterMotion(() => props.visible)
</script>

<template>
  <Transition v-bind="transitionProps">
    <div
      v-if="shown"
      :style="style"
      :class="clsx(`${prefixCls}-mask`, className)"
      v-bind="maskProps"
    />
  </Transition>
</template>
