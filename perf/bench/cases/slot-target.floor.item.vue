<script setup lang="ts">
import Portal from '@v-c/portal'
import SlotRoot from '@v-c/util/dist/SlotRoot'
import { computed, shallowRef } from 'vue'

/** Like slot-target.item.vue, but the child binds the props itself. */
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
</script>

<template>
  <SlotRoot :on-root="setTarget">
    <slot :bind="childProps" />
  </SlotRoot>
  <Portal :open="open" />
</template>
