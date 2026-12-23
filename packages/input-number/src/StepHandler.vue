<script setup lang="ts">
import type { StepHandlerProps } from './interface'
import { classNames as clsx } from '@v-c/util'
import raf from '@v-c/util/dist/raf'
import { onUnmounted } from 'vue'

defineOptions({ name: 'StepHandler' })

const props = withDefaults(defineProps<StepHandlerProps>(), {
  disabled: false,
})

defineEmits<{ step: [up: boolean, emitter: 'handler' | 'keyboard' | 'wheel'] }>()

defineSlots<{ default?: () => any }>()

/**
 * When click and hold on a button - the speed of auto changing the value.
 */
const STEP_INTERVAL = 200

/**
 * When click and hold on a button - the delay before auto changing the value.
 */
const STEP_DELAY = 600

// ======================== Step ========================
let stepTimeout: ReturnType<typeof setTimeout> | undefined
const frameIds: number[] = []

function onStopStep() {
  clearTimeout(stepTimeout)
}

// We will interval update step when hold mouse down
function onStepMouseDown(e: MouseEvent) {
  const up = props.action === 'up'
  e.preventDefault()
  onStopStep()

  props.onStep(up, 'handler')

  // Loop step for interval
  function loopStep() {
    props.onStep(up, 'handler')
    stepTimeout = setTimeout(loopStep, STEP_INTERVAL)
  }

  // First time press will wait some time to trigger loop step update
  stepTimeout = setTimeout(loopStep, STEP_DELAY)
}

onUnmounted(() => {
  onStopStep()
  frameIds.forEach(id => raf.cancel(id))
})

// fix: https://github.com/ant-design/ant-design/issues/43088
// In Safari, When we fire onmousedown and onmouseup events in quick succession,
// there may be a problem that the onmouseup events are executed first,
// resulting in a disordered program execution.
// So, we need to use requestAnimationFrame to ensure that the onmouseup event is executed after the onmousedown event.
function safeOnStopStep() {
  frameIds.push(raf(onStopStep))
}

function getClass() {
  const actionClassName = `${props.prefixCls}-action`
  const directionClassName = `${actionClassName}-${props.action}`
  return clsx(
    actionClassName,
    directionClassName,
    props.disabled && `${directionClassName}-disabled`,
    props.className,
  )
}
</script>

<template>
  <span
    unselectable="on"
    role="button"
    :aria-label="action === 'up' ? 'Increase Value' : 'Decrease Value'"
    :aria-disabled="disabled"
    :class="getClass()"
    :style="style"
    @mouseup="safeOnStopStep"
    @mouseleave="safeOnStopStep"
    @mousedown="onStepMouseDown"
  >
    <slot>
      <span unselectable="on" :class="`${prefixCls}-action-${action}-inner`" />
    </slot>
  </span>
</template>
