<script setup lang="ts">
import type { GetComponent, Reference, TableProps } from '../interface'
import type { VirtualTableProps } from './interface'
import { clsx, get, warning } from '@v-c/util'
import { computed, reactive, ref, watchEffect } from 'vue'
import { DEFAULT_PREFIX, INTERNAL_HOOKS } from '../constant'
import Table from '../Table.vue'
import { useProvideStaticContext } from './context'
import useRenderBody from './useRenderBody'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<VirtualTableProps>(), {
  showHeader: undefined,
  sticky: undefined,
  rowHoverable: undefined,
  tailor: undefined,
  expandRowByClick: undefined,
  defaultExpandAllRows: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const tableRef = ref<Reference | null>(null)
const bodyRef = ref<any>()

const mergedScrollX = computed(() => {
  const scrollX = props.scroll?.x
  if (typeof scrollX !== 'number') {
    if (process.env.NODE_ENV !== 'production') {
      warning(!scrollX, '`scroll.x` in virtual table must be number.')
    }
    return 1
  }
  return scrollX
})

const mergedScrollY = computed(() => {
  const scrollY = props.scroll?.y
  if (typeof scrollY !== 'number') {
    if (process.env.NODE_ENV !== 'production') {
      warning(false, '`scroll.y` in virtual table must be number.')
    }
    return 500
  }
  return scrollY
})

const getComponent: GetComponent = (path, defaultComponent) => {
  return get(props.components, path as any) || defaultComponent
}

function onTablePropScroll(event: Event) {
  props.onScroll?.(event)
}

const staticContext = reactive({
  scrollY: mergedScrollY.value,
  listItemHeight: props.listItemHeight,
  sticky: props.sticky,
  getComponent,
  onScroll: onTablePropScroll,
})

useProvideStaticContext(staticContext)

watchEffect(() => {
  staticContext.scrollY = mergedScrollY.value
  staticContext.listItemHeight = props.listItemHeight
  staticContext.sticky = props.sticky
})

defineExpose({
  get nativeElement() {
    return tableRef.value?.nativeElement
  },
  scrollTo: (config: any) => {
    bodyRef.value?.scrollTo?.(config)
  },
})

const renderBody = useRenderBody(props, bodyRef)

const tableProps = computed(() => {
  const { scroll, listItemHeight, components, ...restProps } = props
  return {
    ...restProps,
    className: clsx(restProps.className, `${props.prefixCls || DEFAULT_PREFIX}-virtual`),
    scroll: { ...scroll, x: mergedScrollX.value, y: mergedScrollY.value },
    components: {
      ...(components || {}),
      body: props.data?.length ? renderBody : undefined,
    },
    internalHooks: INTERNAL_HOOKS,
    tailor: true,
  } as TableProps
})
</script>

<template>
  <Table ref="tableRef" v-bind="{ ...$attrs, ...tableProps } as any">
    <template v-if="slots.default" #default>
      <slot />
    </template>
  </Table>
</template>
