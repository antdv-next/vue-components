<script setup lang="ts">
export interface IndentProps {
  prefixCls: string
  level: number
  isStart?: boolean[]
  isEnd?: boolean[]
}

defineOptions({ name: 'Indent', inheritAttrs: false })

const props = defineProps<IndentProps>()

function getUnitClass(index: number) {
  const baseClassName = `${props.prefixCls}-indent-unit`
  let className = baseClassName
  if (props.isStart?.[index])
    className += ` ${baseClassName}-start`
  if (props.isEnd?.[index])
    className += ` ${baseClassName}-end`
  return className
}
</script>

<template>
  <span aria-hidden="true" :class="`${prefixCls}-indent`">
    <span v-for="i in level" :key="i - 1" :class="getUnitClass(i - 1)" />
  </span>
</template>
