<script setup lang="ts">
import type { StepItem, StepsProps } from './interface'
import { computed } from 'vue'
import { useStepsProvider } from './Context'
import Step from './Step.vue'

defineOptions({ name: 'Steps', inheritAttrs: false })

const props = withDefaults(defineProps<StepsProps>(), {
  prefixCls: 'vc-steps',
  status: 'process',
  current: 0,
  initial: 0,
})

// Always the same one: a new one would be a change of every step
const emptyObject = {}

// ============================= layout =============================
const isVertical = computed(() => props.orientation === 'vertical')
const mergedOrientation = computed(() => isVertical.value ? 'vertical' : 'horizontal')
const mergeTitlePlacement = computed(() => !isVertical.value && props.titlePlacement === 'vertical' ? 'vertical' : 'horizontal')

// ============================== Data ==============================
const mergedItems = computed(() => {
  return (props.items || []).filter(Boolean)
})

const statuses = computed(() => {
  return mergedItems.value.map((item, index) => {
    const itemStatus = item.status
    const stepNumber = props.initial + index
    if (!itemStatus) {
      if (stepNumber === props.current) {
        return props.status
      }
      else if (stepNumber < props.current) {
        return 'finish'
      }
      return 'wait'
    }
    return itemStatus
  })
})

// ============================= events =============================
function onStepClick(next: number) {
  if (props.onChange && props.current !== next) {
    props.onChange(next)
  }
}

useStepsProvider(computed(() => ({
  prefixCls: props.prefixCls,
  classNames: props.classNames!,
  styles: props.styles!,
  ItemComponent: props.components?.item ?? 'div',
})))

// ============================= render =============================
/** Not cached: in the Virtual DOM an item may be changed in place, and is read again on every render. */
function getData(item: StepItem, index: number): StepItem {
  return {
    ...item,
    status: statuses.value[index],
  }
}

function getRootComponent() {
  const { root = 'div' } = props.components ?? {}
  return root
}
</script>

<template>
  <component
    :is="getRootComponent()"
    :class="[
      prefixCls,
      `${prefixCls}-${mergedOrientation}`,
      `${prefixCls}-title-${mergeTitlePlacement}`,
      rootClassName,
      className,
      classNames?.root,
    ]"
    :style="[style, styles?.root]"
    v-bind="$attrs"
  >
    <Step
      v-for="(item, index) in mergedItems"
      :key="initial + index"
      :prefix-cls="prefixCls"
      :class-names="classNames ?? emptyObject"
      :styles="styles ?? emptyObject"
      :data="getData(item, index)"
      :next-status="statuses[index + 1]"
      :active="initial + index === current"
      :index="initial + index"
      :last="mergedItems.length - 1 === index"
      :icon-render="iconRender"
      :item-render="itemRender"
      :item-wrapper-render="itemWrapperRender"
      :on-click="onChange ? onStepClick : undefined"
    />
  </component>
</template>
