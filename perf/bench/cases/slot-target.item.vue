<script setup lang="ts">
import Portal from '@v-c/portal'
import SlotTarget, { useSlotTarget } from '@v-c/util/dist/SlotTarget'
import { computed, shallowRef } from 'vue'

/** The parts of Trigger that run for every instance while its popup is closed. */
const props = defineProps<{ on: boolean }>()

const target = shallowRef<any>()
const open = shallowRef(false)
const setTarget = (root: any) => target.value = root
const show = () => open.value = true
const hide = () => open.value = false

const childProps = computed(() => ({
  'class': props.on ? 'open' : 'closed',
  'aria-expanded': props.on,
  'onClick': show,
  'onFocus': show,
  'onBlur': hide,
  'onPointerenter': show,
  'onPointerleave': hide,
  'onContextmenu': hide,
}))
const renderTarget = useSlotTarget(setTarget)
</script>

<template>
  <template v-if="renderTarget">
    <component :is="renderTarget($slots.default, childProps)" />
    <Portal :open="open" />
  </template>
  <template v-else>
    <SlotTarget :bind="childProps" :on-root="setTarget">
      <slot />
    </SlotTarget>
    <Portal :open="open" />
  </template>
</template>
