<script setup lang="ts">
import type { MenuItemGroupProps } from './interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { toRef } from 'vue'
import { useMenuContext } from './context/MenuContext'
import { useFullPath, useMeasure } from './context/PathContext'
import useChildren from './hooks/useChildren'
import useFreshNode from './hooks/useFreshNode'

defineOptions({ name: 'MenuItemGroup', inheritAttrs: false })

const props = withDefaults(defineProps<MenuItemGroupProps>(), {
  title: undefined,
  warnKey: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const context = useMenuContext()
const connectedKeyPath = useFullPath(toRef(() => props.eventKey))
const measure = useMeasure()
const getChildren = useChildren(slots, connectedKeyPath, true)
const renderNode = useRenderNode()
const freshNode = useFreshNode()
</script>

<template>
  <li
    v-if="!measure"
    role="presentation"
    :style="style"
    :class="clsx(`${context?.prefixCls}-item-group`, $props.class)"
    @click.stop
  >
    <div
      role="presentation"
      :class="clsx(`${context?.prefixCls}-item-group-title`, context?.classes?.listTitle)"
      :style="context?.styles?.listTitle"
      :title="typeof title === 'string' ? title : undefined"
    >
      <component :is="renderNode(freshNode(title))" />
    </div>
    <ul
      role="group"
      :class="clsx(`${context?.prefixCls}-item-group-list`, context?.classes?.list)"
      :style="context?.styles?.list"
    >
      <component :is="renderNode(getChildren())" v-if="getChildren" />
      <slot v-else />
    </ul>
  </li>
  <component :is="renderNode(getChildren())" v-else-if="getChildren" />
  <slot v-else />
</template>
