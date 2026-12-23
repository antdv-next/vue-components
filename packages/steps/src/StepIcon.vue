<script setup lang="ts">
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { useAttrs } from 'vue'
import { useStepIconSemanticContext, useStepsContext } from './Context'

defineOptions({ name: 'StepIcon', inheritAttrs: false })

const attrs = useAttrs()
const stepsContext = useStepsContext()
const stepIconSemanticContext = useStepIconSemanticContext()

// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
function getRestAttrs() {
  const { class: _class, style: _style, ...rest } = attrs
  return pickAttrs(rest, false)
}

// A comment, which is what has always been in an icon without content. `<slot />` drops it,
// and snapshots depend on it.
const emptyNode = null

function getClass() {
  const { prefixCls, classNames } = stepsContext.value ?? {}
  return [`${prefixCls}-item-icon`, classNames?.itemIcon, stepIconSemanticContext.value?.className, attrs.class] as any
}

function getStyle() {
  return [stepsContext.value?.styles?.itemIcon, stepIconSemanticContext.value?.style, attrs.style] as any
}
</script>

<template>
  <div v-bind="getRestAttrs()" :class="getClass()" :style="getStyle()">
    <slot>
      <component :is="emptyNode" />
    </slot>
  </div>
</template>
