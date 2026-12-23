<script setup lang="ts">
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import { useMenuContext } from '../context/MenuContext'
import useFreshNode from '../hooks/useFreshNode'

defineOptions({ name: 'InlineSubMenuList', inheritAttrs: false })

const props = defineProps<{
  /** The child elements, in the Virtual DOM. Vapor has them in the slot. */
  getChildren?: () => any[]
}>()

const menuContext = useMenuContext()
const renderNode = useRenderNode()

// The popup and the inline list both stay mounted once the mode has changed
const freshNode = useFreshNode()
const children = computed(() => freshNode(props.getChildren?.()))
</script>

<template>
  <ul
    :class="clsx(
      menuContext?.prefixCls,
      menuContext?.rtl && `${menuContext.prefixCls}-rtl`,
      `${menuContext?.prefixCls}-sub`,
      `${menuContext?.prefixCls}-${menuContext?.mode === 'inline' ? 'inline' : 'vertical'}`,
    )"
    role="menu"
    v-bind="$attrs"
    :data-menu-list="true"
  >
    <component :is="renderNode(children)" v-if="children" />
    <slot v-else />
  </ul>
</template>
