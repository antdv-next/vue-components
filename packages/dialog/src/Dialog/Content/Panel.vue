<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ContentRef, PanelProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import { useLockFocus } from '@v-c/util/dist/Dom/focus'
import { useFocusBoundaryProvider } from '@v-c/util/dist/Dom/focusBoundary'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, shallowRef } from 'vue'
import { useGetRefContext } from '../../context'
import { undefinedDefaults } from '../../defaults'
import ModalRender from './ModalRender'

// Attributes have never been rendered: `class` is `className` here
defineOptions({ name: 'Panel', inheritAttrs: false })

const props = withDefaults(defineProps<PanelProps>(), { ...undefinedDefaults, isFixedPos: undefined })

const renderNode = useRenderNode()

// ================================= Refs =================================
const { setPanel } = useGetRefContext()
const internalRef = shallowRef<HTMLDivElement>()

function mergeRefFun(el: any) {
  internalRef.value = el
  setPanel?.(el)
  props.holderRef?.(el)
}

const [, registerAllowedElement] = useLockFocus(
  computed(() => !!props.visible && !!props.isFixedPos && props.focusTrap !== false),
  () => internalRef.value!,
)
useFocusBoundaryProvider({
  registerAllowedElement,
})

defineExpose<ContentRef>({
  focus: () => {
    internalRef.value?.focus?.({ preventScroll: true })
  },
})

// ================================ Events ================================
/** Vue merges several listeners into a list. */
function callListener(listener: any, e: Event) {
  [listener].flat().forEach(fn => fn?.(e))
}

// ================================ Style =================================
const contentStyle = computed<CSSProperties>(() => {
  const { width, height } = props
  const style: CSSProperties = { ...props.style }
  if (width !== undefined) {
    style.width = getStylePxValue(width)
  }
  if (height !== undefined) {
    style.height = getStylePxValue(height)
  }
  return style
})

// ================================ Render ================================
/** Replaces `closeIcon`, even without an icon. */
const closableObj = computed(() => {
  const { closable } = props
  return typeof closable === 'object' && closable !== null ? closable : undefined
})
const ariaProps = computed(() => closableObj.value && pickAttrs(closableObj.value, { aria: true, data: true }))

// The title labels the dialog (`aria-labelledby`) and is also exposed as a heading
// so assistive technologies can list and navigate to it (WCAG 1.3.1).
const hasTitle = computed(() => isVueRenderable(props.title))
</script>

<template>
  <div
    :ref="mergeRefFun"
    role="dialog"
    :aria-labelledby="hasTitle ? ariaId : undefined"
    aria-modal="true"
    :style="contentStyle"
    :class="[prefixCls, className]"
    tabindex="-1"
    @mousedown="callListener(onMouseDown, $event)"
    @mouseup="callListener(onMouseUp, $event)"
  >
    <ModalRender :render="modalRender">
      <div :class="clsx(`${prefixCls}-container`, classNames?.container)" :style="styles?.container">
        <button
          v-if="closable"
          type="button"
          aria-label="Close"
          v-bind="ariaProps"
          :class="clsx(`${prefixCls}-close`, classNames?.close)"
          :style="styles?.close"
          :disabled="closableObj?.disabled"
          @click="callListener(onClose, $event)"
        >
          <span v-if="!closableObj && closeIcon == null" :class="`${prefixCls}-close-x`" />
          <component :is="renderNode(closableObj ? closableObj.closeIcon : closeIcon)" v-else />
        </button>
        <div v-if="hasTitle" :class="clsx(`${prefixCls}-header`, classNames?.header)" :style="styles?.header">
          <div
            :class="clsx(`${prefixCls}-title`, classNames?.title)"
            :id="ariaId"
            role="heading"
            aria-level="2"
            :style="styles?.title"
          >
            <component :is="renderNode(title)" />
          </div>
        </div>
        <div
          :class="clsx(`${prefixCls}-body`, classNames?.body)"
          :style="{ ...bodyStyle, ...styles?.body }"
          v-bind="bodyProps"
        >
          <slot />
        </div>
        <div v-if="isVueRenderable(footer)" :class="clsx(`${prefixCls}-footer`, classNames?.footer)" :style="styles?.footer">
          <component :is="renderNode(footer)" />
        </div>
      </div>
    </ModalRender>
  </div>
</template>
