<script setup lang="ts">
import type { DrawerPanelProps } from './inter'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed } from 'vue'
import { useRefContext } from './context'

defineOptions({ name: 'DrawerPanel', inheritAttrs: false })

const props = defineProps<DrawerPanelProps>()

const { setPanel } = useRefContext()
function setRef(el: any) {
  setPanel?.(el)
}

const eventHandlers = computed(() => ({
  onMouseenter: props.onMouseEnter,
  onMouseover: props.onMouseOver,
  onMouseleave: props.onMouseLeave,
  onClick: props.onClick,
  onKeydown: props.onKeyDown,
  onKeyup: props.onKeyUp,
}))
</script>

<template>
  <div
    :ref="setRef"
    :class="[`${prefixCls}-section`, $attrs.class]"
    :style="($attrs.style as any)"
    role="dialog"
    v-bind="{ ...pickAttrs($attrs, { aria: true }), ...eventHandlers }"
    aria-modal="true"
    :id="id"
  >
    <slot />
  </div>
</template>
