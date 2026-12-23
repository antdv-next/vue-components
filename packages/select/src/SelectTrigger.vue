<script setup lang="ts">
import type { ActionType, AlignType, BuildInPlacements } from '@v-c/trigger'
import type { CSSProperties } from 'vue'
import type { Placement, RenderDOMFunc } from './interface'
import Trigger from '@v-c/trigger'
import { clsx } from '@v-c/util'
import { computed, shallowRef } from 'vue'

export interface SelectTriggerProps {
  prefixCls: string
  disabled: boolean
  visible: boolean

  animation?: string
  transitionName?: string
  placement?: Placement
  builtinPlacements?: BuildInPlacements
  popupStyle?: CSSProperties
  popupClassName?: string
  direction?: string
  popupMatchSelectWidth?: boolean | number
  getPopupContainer?: RenderDOMFunc
  popupAlign?: AlignType
  empty: boolean

  onPopupVisibleChange?: ((visible: boolean) => void) | null

  onPopupMouseDown: (event: MouseEvent) => void
  onPopupBlur?: (event: FocusEvent) => void
}

defineOptions({ name: 'SelectTrigger' })

const props = withDefaults(defineProps<SelectTriggerProps>(), {
  popupMatchSelectWidth: undefined,
})

defineSlots<{
  /** The target */
  default?: () => any
  popup?: () => any
}>()

function getBuiltInPlacements(popupMatchSelectWidth: number | boolean): Record<string, AlignType> {
  // Enable horizontal overflow auto-adjustment when a custom dropdown width is provided
  const adjustX = popupMatchSelectWidth === true ? 0 : 1
  return {
    bottomLeft: {
      points: ['tl', 'bl'],
      offset: [0, 4],
      overflow: {
        adjustX,
        adjustY: 1,
      },
      htmlRegion: 'scroll',
    },
    bottomRight: {
      points: ['tr', 'br'],
      offset: [0, 4],
      overflow: {
        adjustX,
        adjustY: 1,
      },
      htmlRegion: 'scroll',
    },
    topLeft: {
      points: ['bl', 'tl'],
      offset: [0, -4],
      overflow: {
        adjustX,
        adjustY: 1,
      },
      htmlRegion: 'scroll',
    },
    topRight: {
      points: ['br', 'tr'],
      offset: [0, -4],
      overflow: {
        adjustX,
        adjustY: 1,
      },
      htmlRegion: 'scroll',
    },
  }
}

const mergedBuiltinPlacements = computed(() =>
  props.builtinPlacements || getBuiltInPlacements(props.popupMatchSelectWidth!),
)

// ===================== Motion ======================
const popupMotion = computed(() => ({
  name: props.animation ? `${props.prefixCls}-dropdown-${props.animation}` : props.transitionName,
}))

// =================== Popup Width ===================
// A numeric `popupMatchSelectWidth` should stretch the popup to at least the
// trigger width (`minWidth`) rather than leave it unstretched (`null`).
// sync ant-design#58511 / rc-select
function getStretch() {
  const { popupMatchSelectWidth } = props
  return popupMatchSelectWidth === false || typeof popupMatchSelectWidth === 'number' ? 'minWidth' : 'width'
}

const mergedPopupStyle = computed(() => typeof props.popupMatchSelectWidth === 'number'
  ? { ...props.popupStyle, width: `${props.popupMatchSelectWidth}px` }
  : props.popupStyle ?? {})

// ===================== Action ======================
const CLICK_ACTIONS: ActionType[] = ['click']
const NO_ACTIONS: ActionType[] = []

// ======================= Ref =======================
const triggerPopupRef = shallowRef()
defineExpose({
  getPopupElement: () => triggerPopupRef.value?.popupElement,
})
</script>

<template>
  <Trigger
    ref="triggerPopupRef"
    :disabled="disabled"
    :show-action="onPopupVisibleChange ? CLICK_ACTIONS : NO_ACTIONS"
    :hide-action="onPopupVisibleChange ? CLICK_ACTIONS : NO_ACTIONS"
    :popup-placement="placement || (direction === 'rtl' ? 'bottomRight' : 'bottomLeft')"
    :builtin-placements="mergedBuiltinPlacements"
    :prefix-cls="`${prefixCls}-dropdown`"
    :stretch="getStretch()"
    :popup-motion="popupMotion"
    :popup-align="popupAlign"
    :popup-visible="visible"
    :get-popup-container="getPopupContainer"
    :popup-class-name="clsx(popupClassName, { [`${prefixCls}-dropdown-empty`]: empty })"
    :popup-style="mergedPopupStyle"
    :on-popup-visible-change="onPopupVisibleChange ?? undefined"
  >
    <slot />
    <template #popup>
      <div @mousedown="onPopupMouseDown" @blur="onPopupBlur?.($event)">
        <slot name="popup" />
      </div>
    </template>
  </Trigger>
</template>
