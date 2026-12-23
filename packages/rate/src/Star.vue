<script setup lang="ts">
import type { StarProps } from './interface'
import KeyCode from '@v-c/util/dist/KeyCode'
import useCharacter from './useCharacter'

defineOptions({ name: 'RateStar', inheritAttrs: false })

// Not `onClick`: it would also take the listener that a tooltip around the star adds
const props = withDefaults(defineProps<Omit<StarProps, 'onClick' | 'characterRender'> & {
  onStarClick?: StarProps['onClick']
}>(), {
  allowHalf: undefined,
  disabled: undefined,
  character: undefined,
  focused: undefined,
})

const renderCharacter = useCharacter(props)

function onHover(e: MouseEvent) {
  if (!props.disabled)
    props.onHover?.(e, props.index!)
}

function onClick(e: MouseEvent) {
  if (!props.disabled)
    props.onStarClick?.(e, props.index!)
}

function onKeyDown(e: KeyboardEvent) {
  if (!props.disabled && e.keyCode === KeyCode.ENTER)
    props.onStarClick?.(e, props.index!)
}

function getClassName() {
  const { prefixCls, index, allowHalf, focused } = props
  const value = props.value!
  const starValue = index! + 1
  let className = prefixCls!
  if (value === 0 && index === 0 && focused) {
    className += ` ${prefixCls}-focused`
  }
  else if (allowHalf && value + 0.5 >= starValue && value < starValue) {
    className += ` ${prefixCls}-half ${prefixCls}-active`
    if (focused) {
      className += ` ${prefixCls}-focused`
    }
  }
  else {
    if (starValue <= value) {
      className += ` ${prefixCls}-full`
    }
    else {
      className += ` ${prefixCls}-zero`
    }
    if (starValue === value && focused) {
      className += ` ${prefixCls}-focused`
    }
  }
  return className
}
</script>

<template>
  <li :class="getClassName()" v-bind="$attrs">
    <div
      role="radio"
      :aria-checked="value! > index! ? 'true' : 'false'"
      :aria-posinset="index! + 1"
      :aria-setsize="count"
      :tabindex="disabled ? -1 : 0"
      @click="onClick"
      @keydown="onKeyDown"
      @mousemove="onHover"
    >
      <div :class="`${prefixCls}-first`">
        <component :is="renderCharacter('first')" />
      </div>
      <div :class="`${prefixCls}-second`">
        <component :is="renderCharacter('second')" />
      </div>
    </div>
  </li>
</template>
