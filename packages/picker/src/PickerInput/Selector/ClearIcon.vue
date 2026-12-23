<script setup lang="ts">
import type { ClearIconProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { usePickerContext } from '../context'

/**
 * Rendered as a real `<button>` rather than a `<span role="button">` so it is
 * focusable and activatable by keyboard, and announced with a label.
 */
defineOptions({ name: 'ClearIcon', inheritAttrs: false })

withDefaults(defineProps<ClearIconProps>(), { icon: undefined })

const context = usePickerContext()
const renderNode = useRenderNode()
</script>

<template>
  <button
    v-bind="$attrs"
    type="button"
    :tabindex="tabIndex"
    :aria-label="label ?? context.locale.clear ?? 'Clear'"
    :class="clsx(`${context.prefixCls}-clear`, context.classNames.suffix)"
    :style="context.styles.suffix"
    @mousedown.prevent
    @blur="onBlur?.($event)"
    @keydown="onKeyDown?.($event)"
    @click.stop="onClear()"
  >
    <component :is="renderNode(icon)" v-if="isVueRenderable(icon)" />
    <span v-else :class="`${context.prefixCls}-clear-btn`" />
  </button>
</template>
