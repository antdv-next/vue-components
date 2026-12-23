<script setup lang="ts">
import type { RenderIconInfo, RenderIconType } from './interface'
import { isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useFreshNode from './hooks/useFreshNode'
import { filterNodes } from './utils/slotUtil'

const props = withDefaults(defineProps<{
  icon?: RenderIconType
  props?: RenderIconInfo
}>(), {
  icon: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const renderNode = useRenderNode()
const freshNode = useFreshNode()

function getIcon() {
  const { icon } = props
  if (icon === null || icon === false) {
    return null
  }

  let iconNode: any
  if (typeof icon === 'function') {
    const childIcons = (icon as any)(props.props)
    if (!childIcons) {
      return slots.default?.()
    }
    iconNode = filterNodes(Array.isArray(childIcons) ? childIcons : [childIcons])
  }
  else if (typeof icon !== 'boolean') {
    // One icon is shared by all items of the menu
    iconNode = freshNode(icon)
  }

  return isVueRenderable(iconNode) ? iconNode : slots.default?.()
}
</script>

<template>
  <component :is="renderNode(getIcon)" />
</template>
