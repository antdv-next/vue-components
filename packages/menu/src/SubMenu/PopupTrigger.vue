<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { MenuMode } from '../interface'
import Trigger from '@v-c/trigger'
import { clsx } from '@v-c/util'
import raf from '@v-c/util/dist/raf'
import { computed, shallowRef, watch } from 'vue'
import { useMenuContext } from '../context/MenuContext'
import placements, { placementsRtl } from '../placements'
import { getMotion } from '../utils/motionUtil'

defineOptions({ name: 'PopupTrigger', inheritAttrs: false })

const props = defineProps<{
  prefixCls: string
  mode: MenuMode
  visible: boolean
  popupStyle?: CSSProperties
  popupClassName?: string
  popupOffset?: number[]
  disabled: boolean
  /** The title alone: a hidden node must not open. */
  overflowDisabled?: boolean
  onVisibleChange: (visible: boolean) => void
}>()

defineSlots<{
  default?: (props: { bind: Record<string, any>, setRef: (node: any) => void }) => any
  popup?: () => any
}>()

const popupPlacementMap: Record<string, string> = {
  'horizontal': 'bottomLeft',
  'vertical': 'rightTop',
  'vertical-left': 'rightTop',
  'vertical-right': 'leftTop',
}

const menuContext = useMenuContext()
const innerVisible = shallowRef(props.visible)

const placement = computed(() => {
  const { rtl, builtinPlacements } = menuContext?.value ?? {}
  return { ...(rtl ? placementsRtl : placements), ...builtinPlacements }
})

const popupPlacement = computed(() => popupPlacementMap[props.mode])

function getTargetMotion() {
  return { ...getMotion(props.mode, menuContext?.value?.motion, menuContext?.value?.defaultMotions) }
}
const targetMotionRef = shallowRef(getTargetMotion())

watch(
  [() => props.mode, () => menuContext?.value?.motion, () => menuContext?.value?.defaultMotions],
  () => {
    /**
     * PopupTrigger is only used for vertical and horizontal types.
     * When collapsed is unfolded, the inline animation will destroy the vertical animation.
     */
    if (props.mode !== 'inline') {
      targetMotionRef.value = getTargetMotion()
    }
  },
)

const mergedMotion = computed(() => ({
  ...targetMotionRef.value,
  appear: true,
}))

// Delay to change visible
watch(
  () => props.visible,
  (visible, _, onCleanup) => {
    const id = raf(() => {
      innerVisible.value = visible
    })
    onCleanup(() => {
      raf.cancel(id)
    })
  },
)

// The trigger is created when the title gets its place: an open one has to start open
watch(
  () => props.overflowDisabled,
  () => {
    innerVisible.value = props.visible
  },
)
</script>

<template>
  <slot v-if="overflowDisabled" :bind="{}" :set-ref="() => {}" />
  <Trigger
    v-else
    :prefix-cls="prefixCls"
    :popup-class-name="clsx(
      `${prefixCls}-popup`,
      { [`${prefixCls}-rtl`]: menuContext?.rtl },
      popupClassName,
      menuContext?.rootClass,
    )"
    :stretch="menuContext?.mode === 'horizontal' ? 'minWidth' : undefined"
    :get-popup-container="menuContext?.getPopupContainer"
    :builtin-placements="placement"
    :popup-placement="popupPlacement"
    :popup-visible="innerVisible"
    :popup-style="popupStyle"
    :popup-align="popupOffset && { offset: popupOffset }"
    :action="disabled ? [] : [menuContext!.triggerSubMenuAction!]"
    :mouse-enter-delay="menuContext?.subMenuOpenDelay"
    :mouse-leave-delay="menuContext?.subMenuCloseDelay"
    :on-open-change="onVisibleChange"
    :force-render="menuContext?.forceSubMenuRender"
    :popup-motion="mergedMotion"
    fresh
  >
    <template #target="{ bind, setRef }">
      <slot :bind="bind" :set-ref="setRef" />
    </template>
    <template #popup>
      <slot name="popup" />
    </template>
  </Trigger>
</template>
