<script setup lang="ts">
import type { DrawerProps } from '../../src'
import { useTemplateRef } from 'vue'
import Drawer from '../../src'
import Counter from './Counter.vue'

defineProps<{ options: DrawerProps & Record<string, any>, innerOptions?: DrawerProps, text?: string, gone?: boolean, onGone?: () => void }>()

const drawer = useTemplateRef<any>('drawer')
defineExpose({ getDrawer: () => drawer.value })
</script>

<template>
  <Drawer v-if="!gone" ref="drawer" root-class-name="outer" v-bind="options">
    <Counter :text="text" @gone="onGone?.()" />
    <Drawer v-if="innerOptions" v-bind="innerOptions" root-class-name="inner">
      inner
    </Drawer>
  </Drawer>
</template>
