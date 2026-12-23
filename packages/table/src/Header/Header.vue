<script setup lang="ts">
import type { HeaderProps } from './interface'
import { clsx } from '@v-c/util'
import { computed } from 'vue'
import { useInjectTableContext } from '../context/TableContext'
import toTag from '../utils/tag'
import HeaderRow from './HeaderRow.vue'
import parseHeaderRows from './parseHeaderRows'

defineOptions({ name: 'TableHeader', inheritAttrs: false })

const props = defineProps<HeaderProps>()

const context = useInjectTableContext()
const headerCls = computed(() => context.classNames?.header || {})
const headerStyles = computed(() => context.styles?.header || {})

const rows = computed(() => parseHeaderRows(props.columns, headerCls.value, headerStyles.value))
</script>

<template>
  <component
    :is="toTag(context.getComponent(['header', 'wrapper'], 'thead'))"
    :class="clsx(`${context.prefixCls}-thead`, headerCls.wrapper)"
    :style="headerStyles.wrapper"
  >
    <HeaderRow
      v-for="(row, rowIndex) in rows"
      :key="rowIndex"
      :class-names="headerCls"
      :styles="headerStyles"
      :flatten-columns="flattenColumns"
      :cells="row"
      :sticky-offsets="stickyOffsets"
      :row-component="context.getComponent(['header', 'row'], 'tr')"
      :cell-component="context.getComponent(['header', 'cell'], 'th')"
      :on-header-row="onHeaderRow"
      :index="rowIndex"
    />
  </component>
</template>
