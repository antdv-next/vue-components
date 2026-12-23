<script setup lang="ts">
import type { ColorBlockProps } from '../interface'
import { computed, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<ColorBlockProps>()

const attrs = useAttrs()

// The template has a branch for each tag, as `:is="'button'"` would find a component
// that an app registers as `Button`.
const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
const innerStyle = computed(() => ({
  background: props.color,
  ...props.innerStyle,
}))
</script>

<template>
  <button
    v-if="$attrs.onClick"
    type="button"
    :aria-label="color"
    v-bind="restAttrs"
    :class="[`${prefixCls}-color-block`, $attrs.class]"
    :style="$attrs.style as any"
  >
    <span :class="[`${prefixCls}-color-block-inner`, innerClassName]" :style="innerStyle" />
  </button>
  <div
    v-else
    v-bind="restAttrs"
    :class="[`${prefixCls}-color-block`, $attrs.class]"
    :style="$attrs.style as any"
  >
    <div :class="[`${prefixCls}-color-block-inner`, innerClassName]" :style="innerStyle" />
  </div>
</template>
