<script setup lang="ts">
import type { SharedPanelProps } from '../../interface'
import { computed } from 'vue'
import { formatValue } from '../../utils/dateUtil'
import { providePanelContext, useInfo } from '../context'
import PanelHeader from '../PanelHeader.vue'
import TimePanelBody from './TimePanelBody/index.vue'

defineOptions({ name: 'TimePanel', inheritAttrs: false })

const props = withDefaults(defineProps<SharedPanelProps>(), {
  showWeek: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  superPrevIcon: undefined,
  superNextIcon: undefined,
})

providePanelContext(useInfo(props, () => 'time'))

const timeProps = computed(() => (typeof props.showTime === 'object' && props.showTime) || {})

const valueText = computed(() => {
  const { value, locale, generateConfig } = props
  const format = timeProps.value.format || locale?.fieldTimeFormat || 'HH:mm:ss'
  return value ? formatValue(value, { locale: locale!, format, generateConfig: generateConfig! }) : '\u00A0'
})
</script>

<template>
  <div :class="`${prefixCls}-time-panel`">
    <PanelHeader>{{ valueText }}</PanelHeader>
    <TimePanelBody v-bind="timeProps" />
  </div>
</template>
