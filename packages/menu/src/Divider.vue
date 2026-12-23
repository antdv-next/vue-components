<script setup lang="ts">
import type { DividerProps } from './interface'
import { clsx } from '@v-c/util'
import { useMenuContext } from './context/MenuContext'
import { useMeasure } from './context/PathContext'

defineOptions({ name: 'Divider' })

defineProps<DividerProps>()

const menuContext = useMenuContext()
const measure = useMeasure()
</script>

<template>
  <li v-if="!measure" role="separator" :class="clsx(`${menuContext?.prefixCls}-item-divider`, $props.class)" :style="style" />
</template>
