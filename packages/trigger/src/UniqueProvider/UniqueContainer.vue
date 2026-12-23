<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { UniqueContainerProps } from './interface'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import { toPropsRefs } from '@v-c/util/dist/props-util'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, shallowRef, watchEffect } from 'vue'
import useOffsetStyle from '../hooks/useOffsetStyle'

const props = defineProps<UniqueContainerProps>()

// motionVisible tracks the actual visibility state after animation completes
// Similar to React CSSMotion's onVisibleChanged callback
const motionVisible = shallowRef(false)

const refs = toPropsRefs(
  props,
  'open',
  'isMobile',
  'align',
  'ready',
  'offsetR',
  'offsetB',
  'offsetX',
  'offsetY',
)

// ========================= Styles =========================
const offsetStyle = useOffsetStyle(
  refs.isMobile,
  refs.ready,
  refs.open,
  refs.align,
  refs.offsetR,
  refs.offsetB,
  refs.offsetX,
  refs.offsetY,
)

// Cache for offsetStyle when ready is true
// Initialize with hidden position to prevent "fly in" on first render
const cachedOffsetStyleRef = shallowRef<CSSProperties>(offsetStyle.value)

watchEffect(() => {
  // Update cached offset style when ready is true
  if (props.ready) {
    cachedOffsetStyleRef.value = offsetStyle.value
  }
})

const mergedStyle = computed<any[]>(() => {
  const { arrowPos, popupSize } = props
  return [
    {
      '--arrow-x': `${arrowPos?.x || 0}px`,
      '--arrow-y': `${arrowPos?.y || 0}px`,
    },
    // `offsetStyle` has the hidden position while not ready
    Object.keys(cachedOffsetStyleRef.value).length ? cachedOffsetStyleRef.value : offsetStyle.value,
    // Apply popup size if available
    popupSize && { width: `${popupSize.width}px`, height: `${popupSize.height}px` },
    props.uniqueContainerStyle,
  ]
})

const containerCls = computed(() => `${props.prefixCls}-unique-container`)

// ========================= Motion =========================
const shown = useAfterMotion(() => props.open)

const mergedTransitionProps = computed(() => {
  const baseTransitionProps: any = getTransitionProps(props.motion?.name, props.motion)
  return {
    ...baseTransitionProps,
    // As in `Popup.vue`
    persisted: true,
    onAfterEnter: (element: Element) => {
      // Mark as visible after enter animation completes
      motionVisible.value = true
      baseTransitionProps.onAfterEnter?.(element)
    },
    onAfterLeave: (element: Element) => {
      // Mark as hidden after leave animation completes
      // This is equivalent to React's leavedClassName behavior
      motionVisible.value = false
      baseTransitionProps.onAfterLeave?.(element)
    },
  }
})
</script>

<template>
  <Transition v-bind="mergedTransitionProps">
    <div
      v-show="shown"
      :class="[
        containerCls,
        uniqueContainerClassName,
        { [`${containerCls}-visible`]: motionVisible, [`${containerCls}-hidden`]: !open },
      ]"
      :style="mergedStyle"
    />
  </Transition>
</template>
