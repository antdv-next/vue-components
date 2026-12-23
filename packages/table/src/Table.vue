<script setup lang="ts">
/**
 * Feature:
 *  - fixed not need to set width
 *  - support `rowExpandable` to config row expand logic
 *  - add `summary` to support `() => VueNode`
 *
 * Update:
 *  - `dataIndex` is `array[]` now
 *  - `expandable` wrap all the expand related props
 *
 * Removed:
 *  - expandIconAsCell
 *  - useFixedHeader
 *  - rowRef
 *  - columns[number].onCellClick
 *  - onRowClick
 *  - onRowDoubleClick
 *  - onRowMouseEnter
 *  - onRowMouseLeave
 *  - getBodyWrapper
 *  - bodyStyle
 *
 * Deprecated:
 *  - All expanded props, move into expandable
 */
import type { CSSProperties, Ref } from 'vue'
import type { ScrollInfoType } from './context/TableContext'
import type { ResizedWidth } from './hooks/useResizableColumns'
import type {
  CustomizeScrollBody,
  Direction,
  GetComponent,
  GetRowKey,
  Key,
  Reference,
  TableLayout,
  TableProps,
} from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { clsx, get, isNonNullable, warning } from '@v-c/util'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import { getTargetScrollBarSize } from '@v-c/util/dist/getScrollBarSize'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import isEqual from '@v-c/util/dist/isEqual'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import { computed, markRaw, nextTick, onMounted, reactive, ref, shallowRef, useAttrs, watch, watchEffect } from 'vue'
import Body from './Body/index.vue'
import ColGroup from './ColGroup.vue'
import { DEFAULT_PREFIX, defaultEmpty, EMPTY_DATA, FOLLOWS_DATA, INTERNAL_HOOKS } from './constant'
import { useProvideTableContext } from './context/TableContext'
import FixedHolder from './FixedHolder/index.vue'
import Footer from './Footer/Footer.vue'
import Header from './Header/Header.vue'
import useCellColumns from './hooks/useCellColumns'
import useColumns from './hooks/useColumns'
import useChildrenColumns from './hooks/useColumns/useChildrenColumns'
import useContentVersion from './hooks/useContentVersion'
import useExpand from './hooks/useExpand'
import useFixedInfo from './hooks/useFixedInfo'
import { useTimeoutLock } from './hooks/useFrame'
import useHover from './hooks/useHover'
import useResizableColumns from './hooks/useResizableColumns'
import useSticky from './hooks/useSticky'
import useStickyOffsets from './hooks/useStickyOffsets'
import useSummary from './hooks/useSummary'
import Panel from './Panel/index.vue'
import StickyScrollBar from './stickyScrollBar.vue'
import toTag from './utils/tag'
import { getColumnsKey, needsReactive, validNumberValue } from './utils/valueUtil'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<TableProps>(), {
  rowKey: 'key',
  // Not `DEFAULT_PREFIX`: the compiler only inlines what it can see
  prefixCls: 'vc-table',
  emptyText: defaultEmpty,
  rowHoverable: true,
  showHeader: undefined,
  sticky: undefined,
  tailor: undefined,
  expandRowByClick: undefined,
  defaultExpandAllRows: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const attrs = useAttrs()

const EMPTY_SCROLL_TARGET = {}

const mergedData = shallowRef(props.data || EMPTY_DATA)
watch(() => props.data, () => {
  mergedData.value = props.data || EMPTY_DATA
})
const hasData = computed(() => !!mergedData.value.length)
const useInternalHooks = computed(() => props.internalHooks === INTERNAL_HOOKS)

const mergedPrefixCls = computed(() => props.prefixCls || DEFAULT_PREFIX)
const mergedRowHoverable = computed(() => props.rowHoverable !== undefined ? props.rowHoverable : true)
const mergedEmptyText = computed(() => props.emptyText === undefined ? defaultEmpty : props.emptyText)
const mergedDirection = computed<Direction>(() => props.direction || 'ltr')

const getComponent: GetComponent = (path, defaultComponent) => {
  return get(props.components, path as any) || defaultComponent
}

const getRowKey = computed<GetRowKey<any>>(() => {
  if (typeof props.rowKey === 'function') {
    return props.rowKey
  }
  const rowKey = props.rowKey ?? 'key'
  return (record: any) => {
    const key = record && record[rowKey]
    if (process.env.NODE_ENV !== 'production') {
      warning(
        key !== undefined,
        'Each record in table should have a unique `key` prop, or set `rowKey` to an unique primary key.',
      )
    }
    return key
  }
})

const customizeScrollBody = computed(() => getComponent(['body']) as CustomizeScrollBody<any>)

const [startRow, endRow, onHover] = useHover()

const [
  expandableConfig,
  expandableType,
  mergedExpandedKeys,
  mergedExpandIcon,
  mergedChildrenColumnName,
  onTriggerExpand,
  expandAllInfo,
] = useExpand(props, mergedData, getRowKey)

const componentWidth = ref(0)

const { childrenColumns, update: updateChildrenColumns } = useChildrenColumns(props, slots)

const fullTableRef = ref<HTMLDivElement | null>(null)
const scrollHeaderRef = shallowRef<any>(null)
const scrollBodyRef = ref<any>(null)
const scrollBodyContainerRef = ref<HTMLDivElement | null>(null)

const resizedWidths = shallowRef(new Map<Key, ResizedWidth>())

const [columns, flattenColumns, flattenScrollX, sourceFlattenColumns] = useColumns(
  {
    prefixCls: mergedPrefixCls,
    columns: computed(() => props.columns),
    childrenColumns,
    expandable: computed(() => !!expandableConfig.value.expandedRowRender),
    columnTitle: computed(() => expandableConfig.value.columnTitle),
    expandedKeys: mergedExpandedKeys,
    controlledExpandedKeys: computed(() => !!expandableConfig.value.expandedRowKeys),
    getRowKey,
    onTriggerExpand,
    expandIcon: mergedExpandIcon,
    ExpandIcon: computed(() => props.components?.ExpandIcon),
    expandAllInfo,
    rowExpandable: computed(() => expandableConfig.value.rowExpandable),
    data: mergedData,
    expandIconColumnIndex: computed(() => expandableConfig.value.expandIconColumnIndex),
    expandedRowOffset: expandableConfig.value.expandedRowOffset,
    direction: mergedDirection,
    expandRowByClick: computed(() => expandableConfig.value.expandRowByClick),
    columnWidth: computed(() => expandableConfig.value.columnWidth),
    fixed: computed(() => expandableConfig.value.fixed),
    scrollWidth: computed(() =>
      useInternalHooks.value && props.tailor && typeof props.scroll?.x === 'number'
        ? props.scroll?.x
        : null,
    ),
    clientWidth: componentWidth,
    resizedWidths,
  },
  computed(() => (useInternalHooks.value ? (props.transformColumns || null) : null)),
)

const mergedScrollX = computed(() => flattenScrollX.value ?? props.scroll?.x)
const hasResizableColumns = computed(() => flattenColumns.value.some(column => column.resizable))

defineExpose({
  get nativeElement() {
    return fullTableRef.value as HTMLDivElement
  },
  scrollTo: (config: any) => {
    const targetRef = scrollBodyRef.value
    const targetElement = getDOM(targetRef)
    if (targetElement instanceof HTMLElement) {
      const { index, top, key, offset, align = 'nearest' } = config || {}
      if (validNumberValue(top)) {
        targetElement.scrollTo({ top })
      }
      else {
        const mergedKey = key ?? getRowKey.value(mergedData.value[index])
        const rowElement = targetElement.querySelector(`[data-row-key="${mergedKey}"]`) as HTMLElement | null
        if (rowElement) {
          rowElement.scrollIntoView({ block: align })
          if (offset) {
            targetElement.scrollTo({ top: targetElement.scrollTop + offset })
          }
        }
      }
    }
    else if (targetRef?.scrollTo) {
      targetRef.scrollTo(config)
    }
  },
} as Reference)

const scrollSummaryRef = shallowRef<any>(null)
const shadowStart = ref(false)
const shadowEnd = ref(false)
const colsWidths = ref(new Map<string | number, number>())

const colsKeys = computed(() => getColumnsKey(flattenColumns.value))
const colWidths = computed(() => colsKeys.value.map(columnKey => colsWidths.value.get(columnKey)))
const getCellColumns = useCellColumns()
const stickyRef = shallowRef<any>(null)
const stickyConfig = useSticky(computed(() => props.sticky), mergedPrefixCls)

const stickyOffsets = useStickyOffsets(colWidths, flattenColumns)

const {
  proxyRef: resizeProxyRef,
  startResize: startColumnResize,
  minTableWidth: resizeMinTableWidth,
} = useResizableColumns({
  direction: mergedDirection,
  rootRef: fullTableRef,
  scrollBodyRef,
  resizedWidths,
  sourceFlattenColumns,
  flattenColumns,
  measuredWidths: colsWidths,
  getFillWidth: () => {
    // Virtual tables fill in JS up to the same width `useWidthColumns` uses.
    const scrollX = props.scroll?.x
    if (useInternalHooks.value && props.tailor) {
      return Math.max(typeof scrollX === 'number' ? scrollX : 0, componentWidth.value)
    }
    // Otherwise the table has `min-width: 100%` of the body plus `scroll.x`.
    const clientWidth = (getDOM(scrollBodyRef.value) as HTMLElement | null)?.clientWidth ?? 0
    let specified = typeof scrollX === 'number' ? scrollX : 0
    if (typeof scrollX === 'string' && /^\d+(?:\.\d+)?(?:px|%)$/.test(scrollX)) {
      specified = scrollX.endsWith('%') ? (clientWidth * Number.parseFloat(scrollX)) / 100 : Number.parseFloat(scrollX)
    }
    return Math.max(specified, clientWidth)
  },
  containerWidth: componentWidth,
  onResizeColumn: () => props.onResizeColumn,
})
const mergedStickyOffsets = computed(() => ({
  ...stickyOffsets.value,
  isSticky: stickyConfig.value.isSticky,
}))
const fixHeader = computed(() => !!(props.scroll && isNonNullable(props.scroll.y)))
// Resizable columns can grow past the container; without horizontal scroll
// the table would overflow the wrapper instead of scrolling inside it.
const horizonScroll = computed(
  () => (!!(props.scroll && isNonNullable(mergedScrollX.value))
    || !!expandableConfig.value.fixed
    || hasResizableColumns.value),
)
const fixColumn = computed(() => horizonScroll.value && flattenColumns.value.some(({ fixed }) => fixed))

const { hasSummary, renderSummary, summaryFixed } = useSummary(props, mergedData)
const fixFooter = computed(() => fixHeader.value || stickyConfig.value.isSticky ? summaryFixed.value : false)

const scrollXStyle = computed<CSSProperties | undefined>(() => {
  if (horizonScroll.value) {
    return { overflowX: 'auto' }
  }
  return undefined
})

const scrollYStyle = computed<CSSProperties | undefined>(() => {
  if (fixHeader.value) {
    return {
      overflowY: hasData.value ? 'scroll' : 'auto',
      maxHeight: typeof props.scroll?.y === 'number' ? `${props.scroll?.y}px` : props.scroll?.y,
    }
  }
  if (horizonScroll.value && !fixHeader.value) {
    return { overflowY: 'hidden' }
  }
  return undefined
})

// Resizing can push the leaves with a `width` past the table width; grow the
// table so columns without one keep their width instead of being squeezed.
const tableScrollX = computed(() => {
  const scrollX = mergedScrollX.value
  const minWidth = resizeMinTableWidth.value
  if (minWidth === undefined || (scrollX != null && typeof scrollX !== 'number')) {
    return scrollX
  }
  return Math.max(scrollX ?? 0, minWidth)
})

const scrollTableStyle = computed<CSSProperties | undefined>(() => {
  if (!horizonScroll.value) {
    return undefined
  }
  const width = tableScrollX.value === true
    ? 'auto'
    : typeof tableScrollX.value === 'number'
      ? `${tableScrollX.value}px`
      : tableScrollX.value
  return {
    width,
    minWidth: '100%',
  }
})

function onColumnResize(columnKey: string | number, width: number) {
  if (colsWidths.value.get(columnKey) !== width) {
    const newWidths = new Map(colsWidths.value)
    newWidths.set(columnKey, width)
    colsWidths.value = newWidths
  }
}

const [setScrollTarget, getScrollTarget] = useTimeoutLock<HTMLElement | null>(null)
const scrollRetryTimeoutMap = new WeakMap<object, ReturnType<typeof setTimeout>>()

function syncScrollLeft(target: { scrollLeft: number }, scrollLeft: number) {
  // A pending retry may hold a stale scrollLeft; always cancel it first.
  const scrollRetryTimeout = scrollRetryTimeoutMap.get(target)
  if (scrollRetryTimeout) {
    clearTimeout(scrollRetryTimeout)
  }

  if (target.scrollLeft !== scrollLeft) {
    target.scrollLeft = scrollLeft

    // Delay to force scroll position if not sync
    // ref: https://github.com/ant-design/ant-design/issues/37179
    const retryTimeout = setTimeout(() => {
      if (target.scrollLeft !== scrollLeft) {
        target.scrollLeft = scrollLeft
      }
    }, 0)

    scrollRetryTimeoutMap.set(target, retryTimeout)
  }
}

function forceScroll(scrollLeft: number, target: any) {
  if (!target) {
    return
  }
  if (typeof target === 'function') {
    target(scrollLeft)
    return
  }

  // Prefer the exposed `scrollLeft` proxy when available, e.g. virtual table body refs.
  // Falling back to native elements here would bypass the virtual list horizontal sync logic.
  if ('scrollLeft' in target) {
    syncScrollLeft(target, scrollLeft)
    return
  }

  const element = (target.nativeElement ? getDOM(target.nativeElement) : getDOM(target)) as HTMLElement | null
  if (element) {
    syncScrollLeft(element, scrollLeft)
  }
}

const scrollInfo = ref<ScrollInfoType>([0, 0])

function onInternalScroll(info: { currentTarget?: HTMLElement, scrollLeft?: number }) {
  const currentTarget = info.currentTarget || (scrollBodyRef.value as HTMLElement)
  const mergedScrollLeft = typeof info.scrollLeft === 'number'
    ? info.scrollLeft
    : currentTarget?.scrollLeft || 0
  const compareTarget = currentTarget || EMPTY_SCROLL_TARGET
  if (!getScrollTarget() || getScrollTarget() === compareTarget) {
    setScrollTarget(compareTarget)
    forceScroll(mergedScrollLeft, scrollHeaderRef.value)
    forceScroll(mergedScrollLeft, scrollBodyRef.value)
    forceScroll(mergedScrollLeft, scrollSummaryRef.value)
    forceScroll(mergedScrollLeft, stickyRef.value?.setScrollLeft)
  }

  const measureTarget = currentTarget || getDOM(scrollHeaderRef.value)
  if (measureTarget) {
    const scrollWidth
      = useInternalHooks.value && props.tailor && typeof mergedScrollX.value === 'number'
        ? mergedScrollX.value
        : measureTarget.scrollWidth
    const clientWidth = measureTarget.clientWidth
    const absScrollStart = Math.abs(mergedScrollLeft)
    const nextScrollInfo: ScrollInfoType = [absScrollStart, scrollWidth - clientWidth]
    scrollInfo.value = isEqual(scrollInfo.value, nextScrollInfo) ? scrollInfo.value : nextScrollInfo

    if (scrollWidth === clientWidth) {
      shadowStart.value = false
      shadowEnd.value = false
      return
    }
    shadowStart.value = absScrollStart > 0
    shadowEnd.value = absScrollStart < scrollWidth - clientWidth - 1
  }
}

function onBodyScroll(event: Event) {
  onInternalScroll({ currentTarget: event.currentTarget as HTMLElement })
  props.onScroll?.(event)
}

function triggerOnScroll() {
  if (horizonScroll.value && scrollBodyRef.value) {
    const bodyElement = getDOM(scrollBodyRef.value) as HTMLElement
    onInternalScroll({
      currentTarget: bodyElement,
      // Read from the body ref instead of the native element: the virtual table body
      // exposes a `scrollLeft` proxy backed by the virtual list horizontal offset,
      // while its native element always reports 0 (offset is transform-based).
      scrollLeft: (scrollBodyRef.value as any)?.scrollLeft,
    })
  }
  else {
    shadowStart.value = false
    shadowEnd.value = false
  }
}

function onFullTableResize(offsetWidth?: number) {
  stickyRef.value?.checkScrollBarVisible?.()
  let mergedWidth = offsetWidth ?? fullTableRef.value?.offsetWidth ?? 0
  if (useInternalHooks.value && props.getContainerWidth && fullTableRef.value) {
    mergedWidth = props.getContainerWidth(fullTableRef.value, mergedWidth) || mergedWidth
  }
  if (mergedWidth !== componentWidth.value) {
    triggerOnScroll()
    componentWidth.value = mergedWidth
  }
}

watch(horizonScroll, () => {
  if (horizonScroll.value) {
    onFullTableResize()
  }
}, { immediate: true, flush: 'post' })

const mounted = ref(false)
watch(
  () => [horizonScroll.value, props.data, columns.value.length],
  async () => {
    if (mounted.value) {
      await nextTick()
      triggerOnScroll()
    }
  },
)
onMounted(() => {
  mounted.value = true
})

const scrollbarSize = ref(0)
// Only the fixed header (FixedHolder) and expanded rows under a fixed header
// read `scrollbarSize`. Measuring it forces a layout of the whole table, so
// skip it for plain tables and measure lazily once a consumer appears.
const needScrollbarSize = computed(() => fixHeader.value || stickyConfig.value.isSticky)
function measureScrollbarSize() {
  if (!props.tailor || !useInternalHooks.value) {
    if (scrollBodyRef.value?.nodeType === 1) {
      scrollbarSize.value = getTargetScrollBarSize(scrollBodyRef.value as HTMLElement).width
    }
    else {
      scrollbarSize.value = getTargetScrollBarSize(scrollBodyContainerRef.value as any).width
    }
  }
}
onMounted(() => {
  if (needScrollbarSize.value) {
    measureScrollbarSize()
  }
})
watch(needScrollbarSize, (need) => {
  if (need && mounted.value) {
    measureScrollbarSize()
  }
}, { flush: 'post' })

watchEffect(() => {
  if (!canUseDom()) {
    return
  }
  if (useInternalHooks.value && props.internalRefs?.body) {
    // eslint-disable-next-line vue/no-mutating-props
    props.internalRefs.body.value = getDOM(scrollBodyRef.value) as HTMLDivElement
  }
})

const TableComponent = computed(() => getComponent(['table'], 'table'))

const mergedTableLayout = computed<TableLayout>(() => {
  if (props.tableLayout) {
    return props.tableLayout
  }
  if (fixColumn.value) {
    return mergedScrollX.value === 'max-content' ? 'auto' : 'fixed'
  }
  if (
    fixHeader.value
    || stickyConfig.value.isSticky
    || hasResizableColumns.value
    || flattenColumns.value.some(({ ellipsis }) => ellipsis)
  ) {
    return 'fixed'
  }
  return 'auto'
})

if (process.env.NODE_ENV !== 'production') {
  watch([hasResizableColumns, mergedTableLayout], ([resizable, layout]) => {
    warning(
      !resizable || layout === 'fixed',
      '`resizable` columns need `tableLayout: \'fixed\'`, but the table resolved to \'auto\' '
      + '(set explicitly, or `scroll.x: \'max-content\'` with fixed columns). '
      + 'Columns cannot be dragged narrower than their content.',
    )
  }, { immediate: true })
}
const ariaProps = pickAttrs(attrs, { aria: true })

const fixedInfoList = useFixedInfo(flattenColumns, mergedStickyOffsets)

// Every body row reads all fields of all columns. These lists are only ever replaced as a
// whole, so rows get them raw: tracking each of those reads would cost every row about 20
// dependencies per column. A column that holds refs stays reactive, which unwraps them, and
// so does one with an object that the cells read into, which may be changed in place.
const contextFlattenColumns = computed(() => markRaw(
  flattenColumns.value.map(column => needsReactive(column) ? reactive(column) : column),
))

const tableContext = reactive<any>({})
useProvideTableContext(tableContext)

function syncTableContext() {
  tableContext.scrollX = mergedScrollX.value
  tableContext.scrollInfo = scrollInfo.value
  tableContext.classNames = props.classNames
  tableContext.styles = props.styles
  tableContext.prefixCls = mergedPrefixCls.value
  tableContext.getComponent = getComponent
  tableContext.scrollbarSize = scrollbarSize.value
  tableContext.direction = mergedDirection.value
  tableContext.fixedInfoList = markRaw(fixedInfoList.value)
  tableContext.isSticky = stickyConfig.value.isSticky
  tableContext.componentWidth = componentWidth.value
  tableContext.fixHeader = fixHeader.value
  tableContext.fixColumn = fixColumn.value
  tableContext.horizonScroll = horizonScroll.value
  tableContext.tableLayout = mergedTableLayout.value
  tableContext.rowClassName = props.rowClassName
  tableContext.expandedRowClassName = expandableConfig.value.expandedRowClassName
  tableContext.expandIcon = mergedExpandIcon.value
  tableContext.expandableType = expandableType.value
  tableContext.expandRowByClick = expandableConfig.value.expandRowByClick
  tableContext.expandedRowRender = expandableConfig.value.expandedRowRender
  tableContext.forceRender = expandableConfig.value.forceRender ?? false
  tableContext.expandedRowOffset = expandableConfig.value.expandedRowOffset
  tableContext.onTriggerExpand = onTriggerExpand
  tableContext.expandIconColumnIndex = expandableConfig.value.expandIconColumnIndex
  tableContext.indentSize = expandableConfig.value.indentSize ?? 15
  tableContext.allColumnsFixedLeft = flattenColumns.value.every(col => col.fixed === 'start')
  tableContext.emptyNode = hasData.value ? null : mergedEmptyText.value
  tableContext.columns = columns.value
  tableContext.flattenColumns = contextFlattenColumns.value
  tableContext.cellColumns = markRaw(getCellColumns(flattenColumns.value, colsKeys.value))
  tableContext.onColumnResize = onColumnResize
  tableContext.colWidths = colWidths.value as number[]
  tableContext.startColumnResize = hasResizableColumns.value ? startColumnResize : undefined
  tableContext.hoverStartRow = startRow.value
  tableContext.hoverEndRow = endRow.value
  tableContext.onHover = onHover
  tableContext.rowExpandable = expandableConfig.value.rowExpandable
  tableContext.onRow = props.onRow
  tableContext.getRowKey = getRowKey.value
  tableContext.expandedKeys = mergedExpandedKeys.value
  tableContext.childrenColumnName = mergedChildrenColumnName.value
  tableContext.rowHoverable = mergedRowHoverable.value
  tableContext.measureRowRender = props.measureRowRender
  tableContext.headerCell = props.headerCell
  tableContext.bodyCell = props.bodyCell
}
watchEffect(syncTableContext)

// ======================== Render ========================
const renderNode = useRenderNode()
const contentVersion = useContentVersion()

// Not `<ResizeObserver>`: as the root, its slot would hide the element from `v-show` and scoped styles in Vapor
useResizeObserver(
  computed(() => !!horizonScroll.value),
  fullTableRef as Ref<HTMLDivElement | undefined>,
  ({ offsetWidth }) => onFullTableResize(offsetWidth),
)

/** For user content that is in the slot of another component. */
function renderContent(content: any, ...args: any[]) {
  void contentVersion.value
  return renderNode(content, ...args)
}

function renderScrollBody() {
  const render = customizeScrollBody.value
  return render((render as any)[FOLLOWS_DATA] ? EMPTY_DATA : mergedData.value, {
    get scrollbarSize() {
      return scrollbarSize.value
    },
    ref: setScrollBodyRef,
    onScroll: onInternalScroll,
  })
}

/** A function, so that `internalRefs.body` is there once the table is mounted. */
function setScrollBodyRef(el: any) {
  scrollBodyRef.value = el
}

function setResizeProxyRef(el: any) {
  resizeProxyRef.value = el
}

const fixedHolderProps = computed(() => ({
  noData: !hasData.value,
  maxContentScroll: horizonScroll.value && mergedScrollX.value === 'max-content',
  colWidths: colWidths.value,
  columCount: flattenColumns.value.length,
  stickyOffsets: mergedStickyOffsets.value,
  onHeaderRow: props.onHeaderRow,
  fixHeader: fixHeader.value,
  scroll: props.scroll,
  columns: columns.value,
  flattenColumns: flattenColumns.value,
  direction: mergedDirection.value,
  stickyClassName: stickyConfig.value.stickyClassName,
  scrollX: tableScrollX.value,
  tableLayout: mergedTableLayout.value,
  onScroll: onInternalScroll,
}) as any)

const bodyColWidths = computed(() => flattenColumns.value.map(({ width }) => width!))

// Positioned by `useResizableColumns` relative to the root, which must therefore be a
// containing block (`position: relative`). Themes supply the visible border and z-index.
// A list for `v-for`: a `v-if` would leave a placeholder in every table without it.
const resizeProxies = computed(() => hasResizableColumns.value ? ['resize-proxy'] : [])

// In an object, so that the template does not pass the value of the ref
const scrollBodySource = { scrollBodyRef }

/** Called first in each render of the table. */
function getRootAttrs() {
  updateChildrenColumns(syncTableContext)
  const { className: attrClassName, style: attrStyle, restAttrs } = getAttrStyleAndClass(attrs)
  const prefixCls = mergedPrefixCls.value

  const tableStyle: CSSProperties = { ...props.style }
  if (stickyConfig.value.isSticky) {
    ;(tableStyle as any)['--columns-count'] = flattenColumns.value.length
  }

  return {
    class: clsx(prefixCls, props.className, {
      [`${prefixCls}-rtl`]: mergedDirection.value === 'rtl',
      [`${prefixCls}-fix-start-shadow`]: horizonScroll.value,
      [`${prefixCls}-fix-end-shadow`]: horizonScroll.value,
      [`${prefixCls}-fix-start-shadow-show`]: horizonScroll.value && shadowStart.value,
      [`${prefixCls}-fix-end-shadow-show`]: horizonScroll.value && shadowEnd.value,
      [`${prefixCls}-layout-fixed`]: props.tableLayout === 'fixed',
      [`${prefixCls}-fixed-header`]: fixHeader.value,
      [`${prefixCls}-fixed-column`]: fixColumn.value,
      [`${prefixCls}-scroll-horizontal`]: horizonScroll.value,
      [`${prefixCls}-has-fix-start`]: flattenColumns.value[0]?.fixed,
      [`${prefixCls}-has-fix-end`]: flattenColumns.value[flattenColumns.value.length - 1]?.fixed === 'end',
    }, attrClassName),
    style: [tableStyle, attrStyle],
    id: props.id,
    ...restAttrs,
  } as Record<string, any>
}
</script>

<template>
  <div ref="fullTableRef" v-bind="getRootAttrs()">
    <Panel
      v-if="title"
      :class="clsx(`${mergedPrefixCls}-title`, classNames?.title)"
      :style="styles?.title"
    >
      <component :is="renderContent(title, mergedData)" />
    </Panel>
    <div
      ref="scrollBodyContainerRef"
      :class="clsx(`${mergedPrefixCls}-container`, classNames?.section)"
      :style="styles?.section"
    >
      <template v-if="fixHeader || stickyConfig.isSticky">
        <FixedHolder
          v-if="showHeader !== false"
          v-bind="fixedHolderProps"
          ref="scrollHeaderRef"
          :sticky-top-offset="stickyConfig.offsetHeader"
          :class-name="`${mergedPrefixCls}-header`"
        >
          <template #default="holder">
            <Header
              :columns="holder.columns"
              :flatten-columns="holder.flattenColumns"
              :sticky-offsets="holder.stickyOffsets"
            />
            <Footer
              v-if="fixFooter === 'top'"
              :sticky-offsets="holder.stickyOffsets"
              :flatten-columns="holder.flattenColumns"
            >
              <component :is="renderNode(renderSummary)" />
            </Footer>
          </template>
        </FixedHolder>

        <component :is="renderContent(renderScrollBody)" v-if="typeof customizeScrollBody === 'function'" />
        <div
          v-else
          :ref="setScrollBodyRef"
          :style="{ ...scrollXStyle, ...scrollYStyle }"
          :class="`${mergedPrefixCls}-body`"
          @scroll="onBodyScroll"
        >
          <component
            :is="toTag(TableComponent)"
            :style="{ ...scrollTableStyle, tableLayout: mergedTableLayout }"
            v-bind="ariaProps"
          >
            <caption v-if="isNonNullable(caption)" :class="`${mergedPrefixCls}-caption`">
              <component :is="renderContent(caption)" />
            </caption>
            <ColGroup :col-widths="bodyColWidths" :columns="flattenColumns" />
            <Body
              :data="mergedData"
              :measure-column-width="fixHeader || horizonScroll || stickyConfig.isSticky"
            />
            <Footer
              v-if="!fixFooter && hasSummary()"
              :sticky-offsets="mergedStickyOffsets"
              :flatten-columns="flattenColumns"
            >
              <component :is="renderNode(renderSummary)" />
            </Footer>
          </component>
        </div>

        <FixedHolder
          v-if="fixFooter && fixFooter !== 'top'"
          v-bind="fixedHolderProps"
          ref="scrollSummaryRef"
          :sticky-bottom-offset="stickyConfig.offsetSummary"
          :class-name="`${mergedPrefixCls}-summary`"
        >
          <template #default="holder">
            <Footer :sticky-offsets="holder.stickyOffsets" :flatten-columns="holder.flattenColumns">
              <component :is="renderNode(renderSummary)" />
            </Footer>
          </template>
        </FixedHolder>

        <StickyScrollBar
          v-if="stickyConfig.isSticky && scrollBodyRef?.nodeType === 1"
          ref="stickyRef"
          v-bind="scrollBodySource"
          :offset-scroll="stickyConfig.offsetScroll"
          :on-scroll="onInternalScroll"
          :container="stickyConfig.container"
          :direction="mergedDirection"
        />
      </template>
      <div
        v-else
        ref="scrollBodyRef"
        :style="{ ...scrollXStyle, ...scrollYStyle, ...styles?.content }"
        :class="clsx(`${mergedPrefixCls}-content`, classNames?.content)"
        @scroll="onBodyScroll"
      >
        <component
          :is="toTag(TableComponent)"
          :style="{ ...scrollTableStyle, tableLayout: mergedTableLayout }"
          v-bind="ariaProps"
        >
          <caption v-if="isNonNullable(caption)" :class="`${mergedPrefixCls}-caption`">
            <component :is="renderContent(caption)" />
          </caption>
          <ColGroup :col-widths="bodyColWidths" :columns="flattenColumns" />
          <Header
            v-if="showHeader !== false"
            :columns="columns"
            :flatten-columns="flattenColumns"
            :sticky-offsets="mergedStickyOffsets"
            :on-header-row="onHeaderRow"
          />
          <Body
            :data="mergedData"
            :measure-column-width="fixHeader || horizonScroll || stickyConfig.isSticky"
          />
          <Footer
            v-if="!fixFooter && hasSummary()"
            :sticky-offsets="mergedStickyOffsets"
            :flatten-columns="flattenColumns"
          >
            <component :is="renderNode(renderSummary)" />
          </Footer>
        </component>
      </div>
    </div>
    <Panel
      v-if="footer"
      :class="clsx(`${mergedPrefixCls}-footer`, classNames?.footer)"
      :style="styles?.footer"
    >
      <component :is="renderContent(footer, mergedData)" />
    </Panel>
    <div
      v-for="key in resizeProxies"
      :key="key"
      :ref="setResizeProxyRef"
      :class="`${mergedPrefixCls}-${key}`"
      :style="{ position: 'absolute', display: 'none', width: 0, pointerEvents: 'none' }"
    />
  </div>
</template>
