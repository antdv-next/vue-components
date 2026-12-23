<script setup lang="ts">
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { MenuMode } from '../interface'
import { getTransitionProps } from '@v-c/util/dist/utils/transition'
import { computed, shallowRef, watch } from 'vue'
import { useInheritableContextProvider, useMenuContext } from '../context/MenuContext'
import { getMotion } from '../utils/motionUtil'
import SubMenuList from './SubMenuList.vue'

defineOptions({ name: 'InlineSubMenuList', inheritAttrs: false })

const props = defineProps<{
  id?: string
  open: boolean
  keyPath: string[]
  getChildren?: () => any[]
}>()

const fixedMode: MenuMode = 'inline'

const menuContext = useMenuContext()

// Always use latest mode check
const sameMode = computed(() => menuContext?.value?.mode === fixedMode)

// We record `destroy` mark here since when mode change from `inline` to others.
// The inline list should remove when motion end.
const destroy = shallowRef(!sameMode.value)

// ================================= Effect =================================
// Reset destroy state when mode change back
watch(sameMode, () => {
  if (sameMode.value) {
    destroy.value = false
  }
})

const mergedOpen = computed(() => sameMode.value ? props.open : false)

// Lazy mount like rc-menu's CSSMotion (`forceRender` + `removeOnLeave: false`):
// keep the sub list out of the DOM until it is opened for the first time,
// then keep it mounted and toggle visibility with `v-show`.
const everOpen = shallowRef(mergedOpen.value)
watch(mergedOpen, (open) => {
  if (open) {
    everOpen.value = true
  }
})

const transitionProps = computed(() => {
  const { motion, defaultMotions } = menuContext?.value ?? {}

  const motionData = { ...getMotion(fixedMode, motion, defaultMotions) } as CSSMotionProps
  // No need appear since nest inlineCollapse changed (align with rc-menu)
  if (props.keyPath.length > 1) {
    motionData.appear = false
  }
  // Hide inline list when mode changed and motion end
  const _onAfterLeave: any = motionData.onAfterLeave
  motionData.onAfterLeave = (el) => {
    if (!sameMode.value) {
      destroy.value = true
    }
    return _onAfterLeave?.(el)
  }
  return {
    ...getTransitionProps(motionData.name, motionData),
    // Or the first opening would enter twice: once for the element, once for `v-show`
    persisted: true,
  }
})

useInheritableContextProvider(() => ({ mode: fixedMode }))
</script>

<template>
  <Transition v-if="!destroy" v-bind="transitionProps">
    <SubMenuList
      v-if="everOpen || menuContext?.forceSubMenuRender"
      v-show="mergedOpen"
      :id="id"
      :get-children="getChildren"
    >
      <slot />
    </SubMenuList>
  </Transition>
</template>
