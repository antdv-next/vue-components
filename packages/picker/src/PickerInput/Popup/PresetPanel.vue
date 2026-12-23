<script setup lang="ts">
import type { ValueDate } from '../../interface'
import type { PresetPanelProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { getEnteredSibling } from '../../utils/uiUtil'

defineOptions({ name: 'PresetPanel', inheritAttrs: false })

const props = defineProps<PresetPanelProps>()

const renderNode = useRenderNode()

function executeValue(value: ValueDate<any>['value']) {
  return typeof value === 'function' ? value() : value
}

function onPresetLeave(event: MouseEvent) {
  if (!getEnteredSibling(event, 'li', 'ul')) {
    props.onHover(null)
  }
}
</script>

<template>
  <div v-if="presets.length" :class="`${prefixCls}-presets`">
    <ul>
      <li
        v-for="({ label, value }, index) in presets"
        :key="index"
        @click="onClick(executeValue(value))"
        @mouseenter="onHover(executeValue(value))"
        @mouseleave="onPresetLeave"
      >
        <component :is="renderNode(label)" />
      </li>
    </ul>
  </div>
</template>
