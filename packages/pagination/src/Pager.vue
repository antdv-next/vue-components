<script setup lang="ts">
import type { PagerProps } from './interface'
import { clsx } from '@v-c/util/dist/classnames'
import { toRaw } from 'vue'
import usePaginationItem, { createPageNode } from './usePaginationItem'

const props = withDefaults(defineProps<PagerProps>(), {
  active: undefined,
  disabled: undefined,
})

function handleClick() {
  props.onClick?.(props.page)
}

function handleKeyPress(e: KeyboardEvent) {
  props.onKeyPress?.(e, props.onClick, props.page)
}

function renderPager() {
  const { page, itemRender } = toRaw(props)
  const node = createPageNode(page)
  return itemRender ? itemRender(page, 'page', node) || null : node
}

const [getItem, itemBind] = usePaginationItem(() => {
  // Read while rendering, which any change of a prop does again: tracking each would only cost time
  const { rootPrefixCls, page, pageLabel, active, className, showTitle, disabled, style } = toRaw(props)
  const prefixCls = `${rootPrefixCls}-item`

  return {
    'title': showTitle ? String(page) : undefined,
    'class': clsx(
      prefixCls,
      `${prefixCls}-${page}`,
      {
        [`${prefixCls}-active`]: active,
        [`${prefixCls}-disabled`]: !page,
      },
      className,
    ),
    'style': style,
    'onClick': handleClick,
    'onKeyDown': handleKeyPress,
    'tabIndex': 0,
    'disabled': disabled || !page,
    'aria-label': `${pageLabel ?? ''} ${page}`.trim(),
    'aria-current': active ? 'page' : undefined,
  }
}, renderPager)
</script>

<template>
  <component :is="getItem()" v-bind="itemBind" />
</template>
