<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { DataDrivenOptionProps, Direction, MentionsProps, Placement } from './interface'
import Trigger from '@v-c/trigger'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, shallowRef } from 'vue'
import DropdownMenu from './DropdownMenu.vue'

defineOptions({ name: 'KeywordTrigger', inheritAttrs: false })

const props = defineProps<KeywordTriggerProps>()

const BUILT_IN_PLACEMENTS = {
  bottomRight: {
    points: ['tl', 'br'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  bottomLeft: {
    points: ['tr', 'bl'],
    offset: [0, 4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  topRight: {
    points: ['bl', 'tr'],
    offset: [0, -4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
  topLeft: {
    points: ['br', 'tl'],
    offset: [0, -4],
    overflow: {
      adjustX: 1,
      adjustY: 1,
    },
  },
}

interface KeywordTriggerProps {
  options: DataDrivenOptionProps[]
  prefixCls?: string
  placement?: Placement
  direction?: Direction
  transitionName?: string
  getPopupContainer?: () => HTMLElement
  popupClassName?: string
  popupStyle?: CSSProperties
  popupRender?: MentionsProps['popupRender']
}

const renderNode = useRenderNode()

const opened = shallowRef(false)
const dropdownPrefix = computed(() => `${props.prefixCls}-dropdown`)
const dropdownPlacement = computed(() => {
  if (props.direction === 'rtl') {
    return props.placement === 'top' ? 'topLeft' : 'bottomLeft'
  }
  return props.placement === 'top' ? 'topRight' : 'bottomRight'
})
const popupMotion = computed(() => ({ name: props.transitionName }))

function afterOpenChange(nextOpen: boolean) {
  opened.value = nextOpen
}

// One node for both, so that the menu stays when `popupRender` returns it as it is
function renderPopup() {
  const dropdownElement = createNode(DropdownMenu, () => ({
    prefixCls: dropdownPrefix.value,
    options: props.options,
    opened: opened.value,
  }))
  return props.popupRender ? props.popupRender(dropdownElement) : dropdownElement
}
</script>

<template>
  <Trigger
    :prefix-cls="dropdownPrefix"
    popup-visible
    :popup-placement="dropdownPlacement"
    :popup-motion="popupMotion"
    :builtin-placements="BUILT_IN_PLACEMENTS"
    :get-popup-container="getPopupContainer"
    :popup-class-name="popupClassName"
    :popup-style="popupStyle"
    :after-open-change="afterOpenChange"
  >
    <slot />
    <template #popup>
      <component :is="renderNode(renderPopup)" />
    </template>
  </Trigger>
</template>
