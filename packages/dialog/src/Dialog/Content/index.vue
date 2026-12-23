<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ContentProps } from './interface'
import useAfterMotion from '@v-c/util/dist/hooks/useAfterMotion'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, nextTick, shallowRef } from 'vue'
import { undefinedDefaults } from '../../defaults'
import { offset } from '../../util'
import Panel from './Panel.vue'

defineOptions({ name: 'Content' })

const props = withDefaults(defineProps<ContentProps>(), undefinedDefaults)

const dialogRef = shallowRef<HTMLDivElement>()

const transformOrigin = shallowRef('')

function onPrepare() {
  const { mousePosition } = props
  nextTick(() => {
    if (dialogRef.value) {
      const elementOffset = offset(dialogRef.value)
      transformOrigin.value = mousePosition && (mousePosition.x || mousePosition.y) ? `${mousePosition.x - elementOffset.left}px ${mousePosition.y - elementOffset.top}px` : ''
    }
  })
}

// ============================= Style ==============================
const contentStyle = computed<CSSProperties>(() => transformOrigin.value
  ? { ...props.style, transformOrigin: transformOrigin.value }
  : { ...props.style })

// ============================= Motion =============================
const keepPanel = computed(() => !props.destroyOnHidden || props.forceRender)

const shown = useAfterMotion(() => props.visible)
const kept = useAfterMotion(() => keepPanel.value)
const opened = useAfterMotion(() => props.visible || keepPanel.value)
// Removed at once, or a panel that closes would still render what was set along with it
const rendered = computed(() => opened.value && (props.visible || keepPanel.value || kept.value))

const transitionProps = computed(() => ({
  ...getTransitionProps(props.motionName),
  // Only `v-show` changes a panel that is kept. Without this, the hooks also run when it is
  // created, even if it is hidden. A panel that is destroyed needs them there.
  persisted: keepPanel.value,
  onBeforeEnter: onPrepare,
  onAfterEnter: () => props.onVisibleChanged?.(true),
  onAfterLeave: () => props.onVisibleChanged?.(false),
}))

function setDialogRef(el: HTMLDivElement) {
  dialogRef.value = el
}
</script>

<template>
  <Transition v-bind="transitionProps">
    <Panel
      v-if="rendered"
      v-show="shown"
      :prefix-cls="prefixCls"
      :class-name="className"
      :style="contentStyle"
      :visible="visible"
      :width="width"
      :height="height"
      :title="title"
      :footer="footer"
      :closable="closable"
      :close-icon="closeIcon"
      :class-names="classNames"
      :styles="styles"
      :body-style="bodyStyle"
      :body-props="bodyProps"
      :modal-render="modalRender"
      :focus-trap="focusTrap"
      :aria-id="ariaId"
      :is-fixed-pos="isFixedPos"
      :on-close="onClose"
      :holder-ref="setDialogRef"
    >
      <slot />
    </Panel>
  </Transition>
</template>
