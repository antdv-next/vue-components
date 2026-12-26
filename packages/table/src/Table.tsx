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
import type { CSSProperties } from 'vue'
import type { ScrollInfoType } from './context/TableContext'
import type { FixedHeaderProps } from './FixedHolder'
import type { SummaryProps } from './Footer/Summary'
import type { ResizedWidth } from './hooks/useResizableColumns'

import type {
  ColumnsType,
  ColumnType,
  CustomizeScrollBody,
  DefaultRecordType,
  Direction,
  ExpandableConfig,
  GetComponent,
  GetComponentProps,
  GetRowKey,
  Key,
  LegacyExpandableProps,
  PanelRender,
  Reference,
  RowClassName,
  TableComponents,
  TableLayout,
  TableSticky,
} from './interface'
import ResizeObserver from '@v-c/resize-observer'
import { clsx, get, isNonNullable, isVueRenderable, warning } from '@v-c/util'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import { getTargetScrollBarSize } from '@v-c/util/dist/getScrollBarSize'
import isEqual from '@v-c/util/dist/isEqual'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { filterEmpty, getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import { computed, defineComponent, effect, isRef, isVNode, markRaw, nextTick, onMounted, reactive, ref, shallowRef, stop, watch, watchEffect } from 'vue'
import Body from './Body'
import ColGroup from './ColGroup'
import { EXPAND_COLUMN, INTERNAL_HOOKS } from './constant'
import { useProvideTableContext } from './context/TableContext'
import FixedHolder from './FixedHolder'
import Footer, { FooterComponents } from './Footer'
import Header from './Header/Header'
import useCellColumns from './hooks/useCellColumns'
import useColumns from './hooks/useColumns'
import useExpand from './hooks/useExpand'
import useFixedInfo from './hooks/useFixedInfo'
import { useTimeoutLock } from './hooks/useFrame'
import useHover from './hooks/useHover'
import useResizableColumns from './hooks/useResizableColumns'
import useSticky from './hooks/useSticky'
import useStickyOffsets from './hooks/useStickyOffsets'
import Panel from './Panel'
import StickyScrollBar from './stickyScrollBar'
import Column from './sugar/Column'
import ColumnGroup from './sugar/ColumnGroup'
import { getColumnsKey, validNumberValue } from './utils/valueUtil'

export const DEFAULT_PREFIX = 'vc-table'

const EMPTY_DATA: any[] = []
const EMPTY_SCROLL_TARGET = {}

function isObject(value: unknown) {
  return !!value && typeof value === 'object'
}

/** Whether the body depends on more of a column than the values of its own fields. */
function needsReactive({ className, ellipsis, ...rest }: ColumnType<any>) {
  return isObject(className) || isObject(ellipsis) || Object.values(rest).some(isRef)
}

export type SemanticName = 'section' | 'title' | 'footer' | 'content'
export type ComponentsSemantic = 'wrapper' | 'cell' | 'row'

export interface TableProps<RecordType = any>
  extends Omit<LegacyExpandableProps<RecordType>, 'showExpandColumn'> {
  'prefixCls'?: string
  'className'?: string
  'style'?: CSSProperties
  'classNames'?: Partial<Record<SemanticName, string>> & {
    body?: Partial<Record<ComponentsSemantic, string>>
    header?: Partial<Record<ComponentsSemantic, string>>
  }
  'styles'?: Partial<Record<SemanticName, CSSProperties>> & {
    body?: Partial<Record<ComponentsSemantic, CSSProperties>>
    header?: Partial<Record<ComponentsSemantic, CSSProperties>>
  }
  // children?: any
  'data'?: readonly RecordType[]
  'columns'?: ColumnsType<RecordType>
  'rowKey'?: string | keyof RecordType | GetRowKey<RecordType>
  'tableLayout'?: TableLayout

  'scroll'?: { x?: number | true | string, y?: number | string }

  'expandable'?: ExpandableConfig<RecordType>
  'indentSize'?: number
  'rowClassName'?: string | RowClassName<RecordType>

  'title'?: PanelRender<RecordType>
  'footer'?: PanelRender<RecordType>
  'summary'?: (data: readonly RecordType[]) => any
  'headerCell'?: (ctx: { column: ColumnType<any>, index: number, text: any }) => any
  'bodyCell'?: (ctx: { column: ColumnType<any>, index: number, text: any, record: RecordType }) => any
  'caption'?: any

  'id'?: string
  'showHeader'?: boolean
  'components'?: TableComponents<RecordType>
  'onRow'?: GetComponentProps<RecordType>
  'onHeaderRow'?: GetComponentProps<readonly ColumnType<RecordType>[]>
  'emptyText'?: any | (() => any)

  'direction'?: Direction
  'sticky'?: boolean | TableSticky
  'rowHoverable'?: boolean

  'onScroll'?: (event: Event) => void
  /**
   * Fired once per drag on a `resizable` column with the committed width.
   * `columnKey` is the leaf key the width is tracked by: the column's `key`, or
   * its position (`key-0`, `key-1-0`, ...) when it has none.
   */
  'onResizeColumn'?: (width: number, column: ColumnType<RecordType>, columnKey: Key) => void

  'internalHooks'?: string
  'transformColumns'?: (columns: ColumnsType<RecordType>) => ColumnsType<RecordType>
  'tailor'?: boolean
  'getContainerWidth'?: (ele: HTMLElement, width: number) => number
  'internalRefs'?: {
    body: { value?: HTMLDivElement | null }
  }
  'measureRowRender'?: (measureRow: any) => any
  'getPopupContainer'?: (triggerNode?: HTMLElement) => HTMLElement

  'onUpdate:expandedRowKeys'?: (keys: readonly any[]) => void
}

function defaultEmpty() {
  return 'No Data'
}

const defaults = {
  rowKey: 'key',
  prefixCls: DEFAULT_PREFIX,
  emptyText: defaultEmpty,
  rowHoverable: true,
} as any

const Table = defineComponent<TableProps<DefaultRecordType>>((props = defaults, { attrs, slots, expose }) => {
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
    renderExpandAll,
  ] = useExpand(props, mergedData, getRowKey)

  const componentWidth = ref(0)

  // Set by the render function: `slots` is not reactive, and must not be called during setup.
  // The computed runs the slot again only when the slot itself or something it reads changes,
  // so inline `render` functions stay the same when only the table renders.
  const columnsSlot = shallowRef<typeof slots.default>()
  const slotChildren = computed(() => columnsSlot.value?.())

  const fullTableRef = ref<HTMLDivElement | null>(null)
  const scrollHeaderRef = ref<any>(null)
  const scrollBodyRef = ref<any>(null)
  const scrollBodyContainerRef = ref<HTMLDivElement | null>(null)

  const resizedWidths = shallowRef(new Map<Key, ResizedWidth>())

  const [columns, flattenColumns, flattenScrollX, sourceFlattenColumns] = useColumns(
    {
      prefixCls: mergedPrefixCls,
      columns: computed(() => props.columns),
      children: slotChildren,
      expandable: computed(() => !!expandableConfig.value.expandedRowRender),
      columnTitle: computed(() => expandableConfig.value.columnTitle),
      expandedKeys: mergedExpandedKeys,
      controlledExpandedKeys: computed(() => !!expandableConfig.value.expandedRowKeys),
      getRowKey,
      onTriggerExpand,
      expandIcon: mergedExpandIcon,
      renderExpandAll,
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

  expose({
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

  const scrollSummaryRef = ref<any>(null)
  const shadowStart = ref(false)
  const shadowEnd = ref(false)
  const colsWidths = ref(new Map<string | number, number>())

  const colsKeys = computed(() => getColumnsKey(flattenColumns.value))
  const colWidths = computed(() => colsKeys.value.map(columnKey => colsWidths.value.get(columnKey)))
  const getCellColumns = useCellColumns()
  const stickyRef = ref<any>(null)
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

  const summaryNode = computed(() => props.summary?.(mergedData.value))
  const fixFooter = computed(() => {
    const node = Array.isArray(summaryNode.value) ? filterEmpty(summaryNode.value)?.[0] : summaryNode.value
    if (!node || !isVNode(node)) {
      return false
    }
    const fixed: any = (node.props as SummaryProps)?.fixed
    return (
      (fixHeader.value || stickyConfig.value.isSticky)
      && (node as any)?.type?.name === 'TableSummary'
      && (fixed || fixed === '')
    )
  })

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

  const onColumnResize = (columnKey: string | number, width: number) => {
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

  const onInternalScroll = (info: { currentTarget?: HTMLElement, scrollLeft?: number }) => {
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

  const onBodyScroll = (event: Event) => {
    onInternalScroll({ currentTarget: event.currentTarget as HTMLElement })
    props.onScroll?.(event)
  }

  const triggerOnScroll = () => {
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

  const onFullTableResize = (offsetWidth?: number) => {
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
  const measureScrollbarSize = () => {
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
  const headerProps = computed(() => ({
    colWidths: colWidths.value,
    columCount: flattenColumns.value.length,
    stickyOffsets: mergedStickyOffsets.value,
    onHeaderRow: props.onHeaderRow,
    fixHeader: fixHeader.value,
    scroll: props.scroll,
  }))

  const emptyNode = computed(() => {
    if (hasData.value) {
      return null
    }
    const emptyText = mergedEmptyText.value
    if (typeof emptyText === 'function') {
      return emptyText()
    }
    return emptyText
  })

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

  const syncTableContext = () => {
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
    tableContext.renderExpandAll = expandableType.value === 'nest' ? renderExpandAll.value : undefined
    tableContext.indentSize = expandableConfig.value.indentSize ?? 15
    tableContext.allColumnsFixedLeft = flattenColumns.value.every(col => col.fixed === 'start')
    tableContext.emptyNode = emptyNode.value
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

  let currentSlot: typeof slots.default
  const updateColumnsSlot = () => {
    // Compare with a plain variable: reading `columnsSlot` would make the render depend on
    // what it writes, and inline `render` or column groups would then loop forever.
    if (props.columns || currentSlot === slots.default) {
      return
    }
    currentSlot = slots.default
    columnsSlot.value = currentSlot
    // The children of this render need the new columns now. The `watchEffect` above runs
    // after it, and never on the server. `effect` keeps these reads out of the render's own.
    stop(effect(syncTableContext))
  }

  const setScrollBodyRef = (el: any) => {
    scrollBodyRef.value = el
  }
  return () => {
    updateColumnsSlot()
    const { className: attrClassName, style: attrStyle, restAttrs } = getAttrStyleAndClass(attrs)
    const renderFixedHeaderTable = (fixedHolderPassProps: FixedHeaderProps<any>) => {
      return (
        <>
          <Header {...fixedHolderPassProps} />
          {fixFooter.value === 'top' && (
            <Footer {...fixedHolderPassProps}>{summaryNode.value}</Footer>
          )}
        </>
      )
    }

    const renderFixedFooterTable = (fixedHolderPassProps: FixedHeaderProps<any>) => (
      <Footer {...fixedHolderPassProps}>{summaryNode.value}</Footer>
    )
    const bodyTableNode = (
      <Body
        data={mergedData.value}
        measureColumnWidth={fixHeader.value || horizonScroll.value || stickyConfig.value.isSticky}
      />
    )
    // Rendered in up to three tables, which cannot share one vnode
    const renderBodyColGroup = () => (
      <ColGroup
        colWidths={flattenColumns.value.map(({ width }) => width!)}
        columns={flattenColumns.value}
      />
    )

    const captionElement = isNonNullable(props.caption)
      ? <caption class={`${mergedPrefixCls.value}-caption`}>{props.caption}</caption>
      : undefined

    let groupTableNode: any
    if (fixHeader.value || stickyConfig.value.isSticky) {
      let bodyContent: any

      if (typeof customizeScrollBody.value === 'function') {
        bodyContent = customizeScrollBody.value(mergedData.value, {
          scrollbarSize: scrollbarSize.value,
          ref: setScrollBodyRef as any,
          onScroll: onInternalScroll,
        })
      }
      else {
        const TableComp = TableComponent.value
        bodyContent = (
          <div
            style={{
              ...scrollXStyle.value,
              ...scrollYStyle.value,
            }}
            onScroll={onBodyScroll}
            ref={setScrollBodyRef}
            class={`${mergedPrefixCls.value}-body`}
          >
            <TableComp
              style={{
                ...scrollTableStyle.value,
                tableLayout: mergedTableLayout.value,
              }}
              {...ariaProps}
            >
              {captionElement}
              {renderBodyColGroup()}
              {bodyTableNode}
              {!fixFooter.value && isVueRenderable(summaryNode.value) && (
                <Footer stickyOffsets={mergedStickyOffsets.value} flattenColumns={flattenColumns.value}>
                  {summaryNode.value}
                </Footer>
              )}
            </TableComp>
          </div>
        )
      }

      const fixedHolderProps = {
        noData: !mergedData.value.length,
        maxContentScroll: horizonScroll.value && mergedScrollX.value === 'max-content',
        ...headerProps.value,
        columns: columns.value,
        flattenColumns: flattenColumns.value,
        direction: mergedDirection.value,
        stickyClassName: stickyConfig.value.stickyClassName,
        scrollX: tableScrollX.value,
        tableLayout: mergedTableLayout.value,
        onScroll: onInternalScroll,
      } as any

      groupTableNode = (
        <>
          {props.showHeader !== false && (
            <FixedHolder
              {...fixedHolderProps}
              stickyTopOffset={stickyConfig.value.offsetHeader}
              className={`${mergedPrefixCls.value}-header`}
              ref={scrollHeaderRef}
              colGroup={renderBodyColGroup()}
              v-slots={{ default: renderFixedHeaderTable }}
            />
          )}

          {bodyContent}

          {fixFooter.value && fixFooter.value !== 'top' && (
            <FixedHolder
              {...fixedHolderProps}
              stickyBottomOffset={stickyConfig.value.offsetSummary}
              className={`${mergedPrefixCls.value}-summary`}
              ref={scrollSummaryRef}
              colGroup={renderBodyColGroup()}
              v-slots={{ default: renderFixedFooterTable }}
            />
          )}

          {stickyConfig.value.isSticky && scrollBodyRef.value?.nodeType === 1 && (
            <StickyScrollBar
              ref={stickyRef}
              offsetScroll={stickyConfig.value.offsetScroll}
              scrollBodyRef={scrollBodyRef}
              onScroll={onInternalScroll}
              container={stickyConfig.value.container}
              direction={mergedDirection.value}
            />
          )}
        </>
      )
    }
    else {
      const TableComp = TableComponent.value
      groupTableNode = (
        <div
          style={{ ...scrollXStyle.value, ...scrollYStyle.value, ...props.styles?.content }}
          class={clsx(`${mergedPrefixCls.value}-content`, props.classNames?.content)}
          onScroll={onBodyScroll}
          ref={scrollBodyRef}
        >
          <TableComp style={{ ...scrollTableStyle.value, tableLayout: mergedTableLayout.value }} {...ariaProps}>
            {captionElement}
            {renderBodyColGroup()}
            {props.showHeader !== false && (
              <Header {...headerProps.value} columns={columns.value} flattenColumns={flattenColumns.value} />
            )}
            {bodyTableNode}
            {!fixFooter.value && isVueRenderable(summaryNode.value) && (
              <Footer stickyOffsets={mergedStickyOffsets.value} flattenColumns={flattenColumns.value}>
                {summaryNode.value}
              </Footer>
            )}
          </TableComp>
        </div>
      )
    }

    const tableStyle: CSSProperties = { ...props.style }
    if (stickyConfig.value.isSticky) {
      ;(tableStyle as any)['--columns-count'] = flattenColumns.value.length
    }

    const fullTable = (
      <div
        class={clsx(mergedPrefixCls.value, props.className, {
          [`${mergedPrefixCls.value}-rtl`]: mergedDirection.value === 'rtl',
          [`${mergedPrefixCls.value}-fix-start-shadow`]: horizonScroll.value,
          [`${mergedPrefixCls.value}-fix-end-shadow`]: horizonScroll.value,
          [`${mergedPrefixCls.value}-fix-start-shadow-show`]: horizonScroll.value && shadowStart.value,
          [`${mergedPrefixCls.value}-fix-end-shadow-show`]: horizonScroll.value && shadowEnd.value,
          [`${mergedPrefixCls.value}-layout-fixed`]: props.tableLayout === 'fixed',
          [`${mergedPrefixCls.value}-fixed-header`]: fixHeader.value,
          [`${mergedPrefixCls.value}-fixed-column`]: fixColumn.value,
          [`${mergedPrefixCls.value}-scroll-horizontal`]: horizonScroll.value,
          [`${mergedPrefixCls.value}-has-fix-start`]: flattenColumns.value[0]?.fixed,
          [`${mergedPrefixCls.value}-has-fix-end`]: flattenColumns.value[flattenColumns.value.length - 1]?.fixed === 'end',
        }, attrClassName)}
        style={[tableStyle, attrStyle]}
        id={props.id}
        ref={fullTableRef}
        {...restAttrs}
      >
        {props.title && (
          <Panel
            className={clsx(`${mergedPrefixCls.value}-title`, props.classNames?.title)}
            style={props.styles?.title}
          >
            {props.title(mergedData.value)}
          </Panel>
        )}
        <div
          ref={scrollBodyContainerRef}
          class={clsx(`${mergedPrefixCls.value}-container`, props.classNames?.section)}
          style={props.styles?.section}
        >
          {groupTableNode}
        </div>
        {props.footer && (
          <Panel
            className={clsx(`${mergedPrefixCls.value}-footer`, props.classNames?.footer)}
            style={props.styles?.footer}
          >
            {props.footer(mergedData.value)}
          </Panel>
        )}
        {hasResizableColumns.value
          ? (
              // Positioned by `useResizableColumns` relative to this root, which must
              // therefore be a containing block (`position: relative`). Themes supply
              // the visible border and z-index.
              <div
                ref={resizeProxyRef}
                class={`${mergedPrefixCls.value}-resize-proxy`}
                style={{ position: 'absolute', display: 'none', width: 0, pointerEvents: 'none' }}
              />
            )
          // `[]` rather than `false`/`null`: Vue renders those as a `<!---->`
          // placeholder, which would show up in every consumer's DOM snapshot.
          : []}
      </div>
    )

    if (horizonScroll.value) {
      return (
        <ResizeObserver onResize={({ offsetWidth }) => onFullTableResize(offsetWidth)}>
          {fullTable}
        </ResizeObserver>
      )
    }
    return fullTable
  }
}, { inheritAttrs: false })

const ImmutableTable = Table

type ImmutableTableType = typeof ImmutableTable & {
  EXPAND_COLUMN: typeof EXPAND_COLUMN
  INTERNAL_HOOKS: typeof INTERNAL_HOOKS
  Column: typeof Column
  ColumnGroup: typeof ColumnGroup
  Summary: typeof FooterComponents
}

;(ImmutableTable as ImmutableTableType).EXPAND_COLUMN = EXPAND_COLUMN
;(ImmutableTable as ImmutableTableType).INTERNAL_HOOKS = INTERNAL_HOOKS
;(ImmutableTable as ImmutableTableType).Column = Column
;(ImmutableTable as ImmutableTableType).ColumnGroup = ColumnGroup
;(ImmutableTable as ImmutableTableType).Summary = FooterComponents

export default ImmutableTable as ImmutableTableType
