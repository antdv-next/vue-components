<script setup lang="ts">
import type { PanelHeaderProps } from './interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import { isSameOrAfter } from '../utils/dateUtil'
import { usePanelContext, usePickerHackContext } from './context'

defineOptions({ name: 'PanelHeader', inheritAttrs: false })

const props = defineProps<PanelHeaderProps>()

const HIDDEN_STYLE = { visibility: 'hidden' } as const

const context = usePanelContext()!
const pickerHackContext = usePickerHackContext()
const renderNode = useRenderNode()

const disabledOffsetPrev = computed(() => {
  const { minDate, generateConfig, locale, pickerValue, panelType } = context.value
  const { offset, getEnd } = props

  if (!minDate || !offset || !getEnd) {
    return false
  }

  const prevPanelLimitDate = getEnd(offset(-1, pickerValue))

  return !isSameOrAfter(generateConfig!, locale!, prevPanelLimitDate, minDate, panelType)
})

const disabledSuperOffsetPrev = computed(() => {
  const { minDate, generateConfig, locale, pickerValue, panelType } = context.value
  const { superOffset, getEnd } = props

  if (!minDate || !superOffset || !getEnd) {
    return false
  }

  const prevPanelLimitDate = getEnd(superOffset(-1, pickerValue))

  return !isSameOrAfter(generateConfig!, locale!, prevPanelLimitDate, minDate, panelType)
})

const disabledOffsetNext = computed(() => {
  const { maxDate, generateConfig, locale, pickerValue, panelType } = context.value
  const { offset, getStart } = props

  if (!maxDate || !offset || !getStart) {
    return false
  }

  const nextPanelLimitDate = getStart(offset(1, pickerValue))

  return !isSameOrAfter(generateConfig!, locale!, maxDate, nextPanelLimitDate, panelType)
})

const disabledSuperOffsetNext = computed(() => {
  const { maxDate, generateConfig, locale, pickerValue, panelType } = context.value
  const { superOffset, getStart } = props

  if (!maxDate || !superOffset || !getStart) {
    return false
  }

  const nextPanelLimitDate = getStart(superOffset(1, pickerValue))

  return !isSameOrAfter(generateConfig!, locale!, maxDate, nextPanelLimitDate, panelType)
})

function onOffset(distance: number) {
  const { offset, onChange } = props
  const { pickerValue } = context.value
  if (offset && onChange) {
    onChange(offset(distance, pickerValue))
  }
}

function onSuperOffset(distance: number) {
  const { superOffset, onChange } = props
  const { pickerValue } = context.value
  if (superOffset && onChange) {
    onChange(superOffset(distance, pickerValue))
  }
}

const headerPrefixCls = computed(() => `${context.value.prefixCls}-header`)
const prevStyle = computed(() => pickerHackContext?.value.hidePrev ? HIDDEN_STYLE : undefined)
const nextStyle = computed(() => pickerHackContext?.value.hideNext ? HIDDEN_STYLE : undefined)

function getBtnClass(name: string, disabled: boolean) {
  const btnCls = `${headerPrefixCls.value}-${name}-btn`
  return disabled ? `${btnCls} ${btnCls}-disabled` : btnCls
}
</script>

<template>
  <div
    v-if="!pickerHackContext?.hideHeader"
    :class="clsx(headerPrefixCls, context.classNames?.header)"
    :style="context.styles?.header"
  >
    <button
      v-if="superOffset"
      type="button"
      :aria-label="context.locale?.previousYear"
      tabindex="-1"
      :class="getBtnClass('super-prev', disabledSuperOffsetPrev)"
      :disabled="disabledSuperOffsetPrev"
      :style="prevStyle"
      @click="onSuperOffset(-1)"
    >
      <component :is="renderNode(context.superPrevIcon === undefined ? '\u00AB' : context.superPrevIcon)" />
    </button>
    <button
      v-if="offset"
      type="button"
      :aria-label="context.locale?.previousMonth"
      tabindex="-1"
      :class="getBtnClass('prev', disabledOffsetPrev)"
      :disabled="disabledOffsetPrev"
      :style="prevStyle"
      @click="onOffset(-1)"
    >
      <component :is="renderNode(context.prevIcon === undefined ? '\u2039' : context.prevIcon)" />
    </button>
    <div :class="`${headerPrefixCls}-view`">
      <slot />
    </div>
    <button
      v-if="offset"
      type="button"
      :aria-label="context.locale?.nextMonth"
      tabindex="-1"
      :class="getBtnClass('next', disabledOffsetNext)"
      :disabled="disabledOffsetNext"
      :style="nextStyle"
      @click="onOffset(1)"
    >
      <component :is="renderNode(context.nextIcon === undefined ? '\u203A' : context.nextIcon)" />
    </button>
    <button
      v-if="superOffset"
      type="button"
      :aria-label="context.locale?.nextYear"
      tabindex="-1"
      :class="getBtnClass('super-next', disabledSuperOffsetNext)"
      :disabled="disabledSuperOffsetNext"
      :style="nextStyle"
      @click="onSuperOffset(1)"
    >
      <component :is="renderNode(context.superNextIcon === undefined ? '\u00BB' : context.superNextIcon)" />
    </button>
  </div>
</template>
