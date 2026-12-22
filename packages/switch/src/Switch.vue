<script setup lang="ts">
import type { SwitchProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { computed, shallowRef, useAttrs } from 'vue'

defineOptions({ name: 'Switch', inheritAttrs: false })

const props = withDefaults(defineProps<SwitchProps>(), {
  prefixCls: 'vc-switch',
  checked: undefined,
  defaultChecked: undefined,
  disabled: undefined,
})

const attrs = useAttrs()
const renderNode = useRenderNode()
const btnRef = shallowRef<HTMLButtonElement>()

// `checked` wins while it is given and clears the inner state, so a released
// switch starts unchecked. Clearing in place triggers nothing.
const inner = shallowRef<{ checked?: boolean }>({ checked: props.defaultChecked ?? false })
const innerChecked = computed(() => {
  const state = inner.value
  if (props.checked === undefined)
    return state.checked
  state.checked = undefined
  return props.checked
})

function triggerChange(
  newChecked: boolean,
  event: MouseEvent | KeyboardEvent,
) {
  let mergedChecked = innerChecked.value

  if (!props.disabled && newChecked !== innerChecked.value) {
    mergedChecked = newChecked
    if (props.checked === undefined)
      inner.value = { checked: newChecked }
    props.onChange?.(mergedChecked, event)
  }
  props['onUpdate:checked']?.(mergedChecked!)

  return mergedChecked
}

function onInternalKeyDown(e: KeyboardEvent) {
  if (e.which === KeyCode.LEFT)
    triggerChange(false, e)
  else if (e.which === KeyCode.RIGHT)
    triggerChange(true, e)

  props.onKeyDown?.(e as any)
}

function onInternalClick(e: MouseEvent) {
  const ret = triggerChange(!innerChecked.value, e)
  // [Legacy] trigger onClick with value
  props.onClick?.(ret!, e)
}

defineExpose({
  btnRef,
})

// Listed instead of `...rest`, which would track every prop in Vapor. `checked` is
// bound in the template, so that toggling does not redo the others.
const forwardedProps = ['tabIndex', 'title', 'defaultChecked'] as const

const buttonAttrs = computed(() => {
  const res: Record<string, any> = {}
  for (const key of forwardedProps) {
    if (props[key] !== undefined)
      res[key] = props[key]
  }
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not.
  const { class: _class, ...rest } = attrs
  return Object.assign(res, rest)
})

function getClass() {
  const { prefixCls } = props
  return [
    attrs.class,
    prefixCls,
    props.className,
    innerChecked.value && `${prefixCls}-checked`,
    props.disabled && `${prefixCls}-disabled`,
  ] as any
}
</script>

<template>
  <button
    v-bind="buttonAttrs"
    ref="btnRef"
    :checked="checked as any"
    type="button"
    role="switch"
    :aria-checked="innerChecked"
    :disabled="disabled"
    :class="getClass()"
    @keydown="onInternalKeyDown"
    @click="onInternalClick"
  >
    <component :is="renderNode(loadingIcon)" />
    <span :class="`${prefixCls}-inner`">
      <span :class="[`${prefixCls}-inner-checked`, classNames?.content]" :style="styles?.content">
        <component :is="renderNode(checkedChildren)" />
      </span>
      <span :class="[`${prefixCls}-inner-unchecked`, classNames?.content]" :style="styles?.content">
        <component :is="renderNode(unCheckedChildren)" />
      </span>
    </span>
  </button>
</template>
