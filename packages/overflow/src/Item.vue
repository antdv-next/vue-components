<script setup lang="ts">
import type { SizeInfo } from '@v-c/resize-observer'
import type { Key } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { ItemProps } from './interface'
import { classNames } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { onUnmounted, toRaw, useAttrs } from 'vue'
import Measured from './Measured.vue'

defineOptions({ name: 'OverflowItem', inheritAttrs: false })

const props = withDefaults(defineProps<ItemProps>(), {
  component: 'div',
})

// The Virtual DOM renders again for every changed prop anyway. Tracking them as well would
// queue one more job per item each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

// The slot of a component is rendered by that one, which only knows what it tracks
const contentProps = () => rawProps.responsive ? props : rawProps

const attrs = useAttrs()
const renderNode = useRenderNode()

let registered = false

function internalRegisterSize(width: number | null) {
  const key = (props.itemKey ?? props.order) as Key
  registered = true
  props.registerSize(key, width)
}

function onInternalResize({ offsetWidth }: SizeInfo) {
  internalRegisterSize(offsetWidth)
}

onUnmounted(() => {
  // Without `responsive` there never was a size to forget
  if (registered || props.responsive)
    internalRegisterSize(null)
})

// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
function getItemAttrs() {
  const { class: classAttr, className, style: styleAttr, ...restAttrs } = attrs as Record<string, any>
  const { invalidate, responsive } = rawProps
  const mergedHidden = responsive && !rawProps.display

  // Only what there is: each key costs a write to the DOM whenever an item is updated
  const style: CSSProperties = {}
  if (!invalidate) {
    style.opacity = mergedHidden ? 0 : 1
    if (mergedHidden) {
      style.height = 0
      style.overflowY = 'hidden'
    }
    if (responsive)
      style.order = rawProps.order
    if (mergedHidden) {
      style.pointerEvents = 'none'
      style.position = 'absolute'
    }
  }

  const res: Record<string, any> = {
    class: classNames(!invalidate && rawProps.prefixCls, rawProps.class, classAttr, className),
    style: rawProps.style || styleAttr ? [style, rawProps.style, styleAttr] : style,
  }
  if (mergedHidden)
    res['aria-hidden'] = true
  if (responsive) {
    res.measuredIs = rawProps.component
    res.measuredDisabled = rawProps.responsiveDisabled
    res.onMeasured = onInternalResize
  }
  return Object.assign(res, restAttrs)
}
</script>

<template>
  <component :is="rawProps.responsive ? Measured : rawProps.component ?? 'div'" v-bind="getItemAttrs()">
    <slot>
      <component :is="renderNode(contentProps().item !== undefined && contentProps().renderItem, contentProps().item, { index: contentProps().order })" />
    </slot>
  </component>
</template>
