<script setup lang="ts">
import type { CheckboxProps } from './interface'
import { classNames } from '@v-c/util'
import { computed, nextTick, onBeforeUnmount, onMounted, shallowRef, useAttrs } from 'vue'
import { inputRestorers } from './restorers'

defineOptions({ name: 'Checkbox', inheritAttrs: false })

// An absent boolean prop must stay `undefined`: `checked` tells controlled from
// uncontrolled by it, and the change event reports the props as they were given.
const props = withDefaults(defineProps<CheckboxProps>(), {
  checked: undefined,
  defaultChecked: undefined,
  disabled: undefined,
  autoFocus: undefined,
  readOnly: undefined,
  required: undefined,
})

const attrs = useAttrs()

const inputRef = shallowRef<HTMLInputElement>()
const holderRef = shallowRef<HTMLSpanElement>()

// `checked` wins while it is given and clears the inner state, so a released
// checkbox starts unchecked. The object is replaced on a click but cleared in
// place, which triggers nothing. One ref and one computed instead of
// `useMergedState`: its refs and watchers add up when a page has many of these.
const inner = shallowRef({ checked: props.defaultChecked })
const rawValue = computed(() => {
  const state = inner.value
  if (props.checked === undefined)
    return state.checked
  state.checked = undefined
  return props.checked
})

function setRawValue(checked: boolean) {
  inner.value = { checked }
}

function restoreChecked() {
  if (inputRef.value && props.checked !== undefined)
    inputRef.value.checked = !!props.checked
}

function restoreControlledState() {
  const input = inputRef.value
  if (!input)
    return

  restoreChecked()
  if (input.type !== 'radio' || !input.name)
    return

  // Native activation also unchecks the previous radio, without firing change.
  // Match the DOM group rather than component ancestry (including form=).
  const root = input.getRootNode() as Document | DocumentFragment | HTMLElement
  root.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((other) => {
    if (other !== input && other.name === input.name && other.form === input.form)
      inputRestorers.get(other)?.()
  })
}

defineExpose({
  focus: () => {
    inputRef.value?.focus()
  },
  blur: () => {
    inputRef.value?.blur()
  },
  input: inputRef,
  nativeElement: holderRef,
})

onMounted(() => {
  if (inputRef.value)
    inputRestorers.set(inputRef.value, restoreChecked)
  if (props.autoFocus)
    inputRef.value?.focus()
})

onBeforeUnmount(() => {
  if (inputRef.value)
    inputRestorers.delete(inputRef.value)
})

function handleChange(e: Event) {
  if (props.disabled)
    return

  const checked = (e.target as HTMLInputElement).checked
  if (props.checked === undefined)
    setRawValue(checked)

  try {
    props['onUpdate:checked']?.(checked)
    props.onChange?.({
      target: {
        ...attrs,
        ...props,
        checked,
      },
      stopPropagation() {
        e.stopPropagation()
      },
      preventDefault() {
        e.preventDefault()
      },
      nativeEvent: e,
    })
  }
  finally {
    // Vue does not restore controlled inputs when their prop stays unchanged.
    // Wait for parent updates before restoring the latest controlled state.
    nextTick(restoreControlledState)
  }
}

function getClass() {
  const prefixCls = props.prefixCls ?? 'vc-checkbox'
  let cls = prefixCls
  if (attrs.class)
    cls += ` ${classNames(attrs.class as string)}`
  if (rawValue.value)
    cls += ` ${prefixCls}-checked`
  if (props.disabled)
    cls += ` ${prefixCls}-disabled`
  return cls
}

// Props handed to the input as they are. Listed rather than taken with
// `...rest`: in Vapor, spreading `props` tracks every prop one by one, and any
// change of them would build the object again.
const forwardedProps = ['id', 'name', 'tabIndex', 'onFocus', 'onBlur', 'autoFocus', 'readOnly', 'required', 'value'] as const

const inputAttrs = computed(() => {
  const res: Record<string, any> = {}
  for (const key of forwardedProps) {
    // An explicit `undefined` value would submit "" instead of the native "on".
    if (props[key] !== undefined)
      res[key] = props[key]
  }
  // Reading `class` matters in the Virtual DOM: only reading a key tracks
  // `attrs`, listing them does not.
  const { class: _class, style: _style, ...rest } = attrs
  return Object.assign(res, rest)
})
</script>

<template>
  <span ref="holderRef" :class="getClass()" :title="title" :style="[$attrs.style as any]">
    <input
      v-bind="inputAttrs"
      ref="inputRef"
      :class="`${prefixCls ?? 'vc-checkbox'}-input`"
      :disabled="disabled"
      :checked="!!rawValue"
      :type="type ?? 'checkbox'"
      @change="handleChange"
    >
  </span>
</template>
