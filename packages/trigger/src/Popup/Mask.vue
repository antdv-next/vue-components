<script setup lang="ts">
import type { MaskProps } from './interface'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed } from 'vue'

defineOptions({ name: 'PopupMask', inheritAttrs: false })

const props = withDefaults(defineProps<MaskProps>(), {
  open: undefined,
  mask: undefined,
  mobile: undefined,
})

const shown = useAfterMotion(() => props.open)
const transitionProps = computed(() => getTransitionProps(props.motion?.name, props.motion))
</script>

<template>
  <Transition v-if="mask" v-bind="transitionProps">
    <div
      v-if="shown"
      :style="{ zIndex }"
      :class="[`${prefixCls}-mask`, mobile && `${prefixCls}-mask-mobile`, $attrs.class]"
    />
  </Transition>
</template>
