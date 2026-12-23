<script setup lang="ts">
import type { TriggerRef } from '@v-c/trigger'
import type { TooltipProps, TooltipSlots } from './interface'
import { Trigger } from '@v-c/trigger'
import { clsx } from '@v-c/util'
import useId from '@v-c/util/dist/hooks/useId'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { computed, shallowRef, toRaw } from 'vue'
import useDescribedTarget from './hooks/useDescribedTarget'
import useRenderTarget from './hooks/useRenderTarget'
import placements from './placements'
import Popup from './Popup.vue'

defineOptions({ name: 'VcTooltip', inheritAttrs: false })

const props = withDefaults(defineProps<TooltipProps>(), {
  mouseEnterDelay: 0,
  mouseLeaveDelay: 0.1,
  prefixCls: 'vc-tooltip',
  trigger: () => ['hover', 'focus'],
  placement: 'right',
  align: () => ({}),
  showArrow: true,
  visible: undefined,
  defaultVisible: undefined,
  forceRender: undefined,
  fresh: undefined,
  disabled: undefined,
  popupVisible: undefined,
  destroyOnHidden: undefined,
  unique: undefined,
  overlay: undefined,
  arrowContent: undefined,
})
const slots = defineSlots<TooltipSlots>()

const renderNode = useRenderNode()

// For what is only read to render, which the Virtual DOM does for every changed prop anyway. The
// popup is rendered by another component, which only knows what it tracks: `props` there.
// In Vapor there is nothing raw. A function, as the template would ask the props if they are a ref.
const rawProps = toRaw(props)
const getProps = () => rawProps
const mergedId = useId(props.id)
const triggerRef = shallowRef<TriggerRef>()

// ========================= Arrow ==========================
// Process arrow configuration
const mergedArrow = computed(() => {
  const { showArrow, classNames, styles, arrowContent } = props
  if (!showArrow) {
    return false
  }
  // Convert true to object for unified processing
  const arrowConfig = showArrow === true ? {} : showArrow
  // Apply semantic styles with unified logic
  return {
    ...arrowConfig,
    className: clsx(arrowConfig.className, classNames?.arrow),
    style: { ...arrowConfig.style, ...styles?.arrow },
    content: arrowConfig.content ?? arrowContent,
  }
})

defineExpose({
  nativeElement: computed(() => triggerRef.value?.nativeElement),
  popupElement: computed(() => triggerRef.value?.popupElement),
  forceAlign: () => {
    triggerRef.value?.forceAlign()
  },
})

// ========================= Target =========================
function getDescription(open: boolean) {
  return open && (slots.overlay || props.overlay != null) ? mergedId : undefined
}

const renderTarget = useRenderTarget(slots, getDescription)
const { getTargetProps, onRoot } = renderTarget ? {} as Partial<ReturnType<typeof useDescribedTarget>> : useDescribedTarget(getDescription)
</script>

<template>
  <Trigger
    ref="triggerRef"
    :popup-class-name="getProps().classNames?.root"
    :prefix-cls="getProps().prefixCls"
    :action="getProps().trigger"
    :builtin-placements="getProps().builtinPlacements ?? placements"
    :popup-placement="getProps().placement"
    :popup-align="getProps().align"
    :get-popup-container="getProps().getTooltipContainer"
    :on-open-change="getProps().onVisibleChange"
    :after-open-change="getProps().afterVisibleChange"
    :popup-motion="getProps().motion"
    :default-popup-visible="getProps().defaultVisible"
    :popup-visible="getProps().visible"
    :auto-destroy="getProps().destroyOnHidden"
    :mouse-leave-delay="getProps().mouseLeaveDelay"
    :popup-style="getProps().styles?.root"
    :mouse-enter-delay="getProps().mouseEnterDelay"
    :arrow="mergedArrow"
    :unique-container-class-name="getProps().classNames?.uniqueContainer"
    :unique-container-style="getProps().styles?.uniqueContainer"
    :on-popup-align="getProps().onPopupAlign"
    :disabled="getProps().disabled"
    :fresh="getProps().fresh"
    :force-render="getProps().forceRender"
    :z-index="getProps().zIndex"
    :unique="getProps().unique"
    v-bind="$attrs"
  >
    <template v-if="renderTarget" #default="{ open }">
      <component :is="renderTarget(open)" />
    </template>
    <template v-else #target="target">
      <SlotTarget :bind="getTargetProps!(target)" :on-root="(...args) => onRoot!(target, ...args)">
        <slot :open="target.open" />
      </SlotTarget>
    </template>
    <template #popup>
      <Popup
        :id="mergedId"
        :prefix-cls="prefixCls"
        :class-names="classNames"
        :styles="styles"
      >
        <slot name="overlay">
          <component :is="renderNode(overlay)" />
        </slot>
      </Popup>
    </template>
  </Trigger>
</template>
