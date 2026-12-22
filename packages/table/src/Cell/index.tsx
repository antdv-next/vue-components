import type { ComputedRef, CSSProperties } from 'vue'
import type {
  AlignType,
  CellEllipsisType,
  CellType,
  ColumnType,
  CustomizeComponent,
  DataIndex,
  DefaultRecordType,
  RenderedCell,
  ScopeType,
} from '../interface'
import { clsx, isNonNullable, warning } from '@v-c/util'
import { filterEmpty, getStylePxValue } from '@v-c/util/dist/props-util'
import getValue from '@v-c/util/dist/utils/get'
import { computed, defineComponent, isVNode, shallowRef, toRaw, toRef, watch } from 'vue'
import { useInjectPerfContext } from '../context/PerfContext'
import { useInjectTableContext } from '../context/TableContext'
import { omitClassName } from '../utils/valueUtil'
import useHoverState from './useHoverState'

export interface CellProps<RecordType extends DefaultRecordType> {
  prefixCls?: string
  className?: string
  style?: CSSProperties
  record?: RecordType
  /** `column` index is the real show rowIndex */
  index?: number
  /** `colIndex` is for column position, mainly for header cells */
  colIndex?: number
  /** the index of the record. For the render(value, record, renderIndex) */
  renderIndex?: number
  dataIndex?: DataIndex<RecordType>
  render?: ColumnType<RecordType>['render']
  component?: CustomizeComponent
  // children?: any
  children?: any
  colSpan?: number
  rowSpan?: number
  /** @private Original rowSpan before patching it for expanded rows */
  hoverRowSpan?: number
  scope?: ScopeType
  ellipsis?: CellEllipsisType
  align?: AlignType

  shouldCellUpdate?: (record: RecordType, prevRecord: RecordType) => boolean

  column?: ColumnType<RecordType>

  // Fixed
  fixStart?: number | false
  fixEnd?: number | false
  fixedStartShadow?: boolean
  fixedEndShadow?: boolean
  offsetFixedStartShadow?: number
  offsetFixedEndShadow?: number
  zIndex?: number
  zIndexReverse?: number
  allColsFixedLeft?: boolean

  // ====================== Private Props ======================
  /** @private Used for `expandable` with nest tree */
  appendNode?: any
  additionalProps?: Record<string, any>

  rowType?: 'header' | 'body' | 'footer'

  isSticky?: boolean
}

function getTitleFromCellRenderChildren({
  ellipsis,
  rowType,
  children,
}: Pick<CellProps<any>, 'ellipsis' | 'rowType' | 'children'>) {
  const ellipsisConfig = ellipsis === true ? { showTitle: true } : ellipsis
  const showTitle = !!(ellipsisConfig && typeof ellipsisConfig === 'object' && ellipsisConfig.showTitle)
  if (ellipsisConfig && (showTitle || rowType === 'header')) {
    if (typeof children === 'string' || typeof children === 'number') {
      return children.toString()
    }
    if (isVNode(children) && typeof children.children === 'string') {
      return children.children
    }
    if (Array.isArray(children)) {
      const first = filterEmpty(children)[0]
      if (typeof first === 'string' || typeof first === 'number') {
        return first.toString()
      }
      if (isVNode(first) && typeof first.children === 'string') {
        return first.children
      }
    }
  }
  return undefined
}

function isMovingInRow(event?: MouseEvent) {
  const row = (event?.currentTarget as Element | null | undefined)?.parentElement
  const target = event?.relatedTarget
  return !!row && target instanceof Node && target !== row && row.contains(target)
}

/**
 * For `onMouseEnter` / `onMouseLeave`, the names React uses: to Vue they are not the native
 * events. It does call `onMouseenter` / `onMouseleave`, which are spread onto the cell.
 */
function callHandler(handler: any, event: MouseEvent) {
  if (Array.isArray(handler)) {
    handler.forEach(fn => fn?.(event))
  }
  else {
    handler?.(event)
  }
}

interface CellContent {
  rawChildNode: any
  legacyCellProps: CellType<any> | undefined
}

function isRenderCell<RecordType>(data: any): data is RenderedCell<RecordType> {
  return data && typeof data === 'object' && !Array.isArray(data) && !isVNode(data)
}

function resolveCellRender<RecordType>({
  record,
  dataIndex,
  renderIndex,
  children,
  render,
  perfRecord,
}: {
  record: RecordType | undefined
  dataIndex: DataIndex<RecordType> | undefined
  renderIndex: number
  children: any
  render?: ColumnType<RecordType>['render']
  perfRecord?: { renderWithProps: boolean }
}): [any, CellType<RecordType>?] | [any] {
  if (isNonNullable(children)) {
    return [children]
  }

  const path
    = dataIndex === null || dataIndex === undefined || dataIndex === ''
      ? []
      : Array.isArray(dataIndex)
        ? dataIndex
        : [dataIndex]

  const value: any = getValue(record as any, path as any)
  let returnChildNode = value
  let returnCellProps: CellType<RecordType> | undefined

  if (render) {
    const renderData = render(value, record as RecordType, renderIndex)
    if (isRenderCell<RecordType>(renderData)) {
      if (process.env.NODE_ENV !== 'production') {
        warning(
          false,
          '`columns.render` return cell props is deprecated with perf issue, please use `onCell` instead.',
        )
      }
      returnChildNode = renderData.props?.children ?? renderData.children
      returnCellProps = renderData.props
      if (perfRecord) {
        perfRecord.renderWithProps = true
      }
    }
    else {
      returnChildNode = renderData
    }
  }

  return [returnChildNode, returnCellProps] as [any, CellType<RecordType>?] | [any]
}

const Cell = defineComponent<CellProps<any>>({
  name: 'TableCell',
  props: [
    'prefixCls',
    'className',
    'style',
    'record',
    'index',
    'colIndex',
    'renderIndex',
    'dataIndex',
    'render',
    'component',
    'children',
    'colSpan',
    'rowSpan',
    'hoverRowSpan',
    'scope',
    'ellipsis',
    'align',
    'shouldCellUpdate',
    'column',
    'fixStart',
    'fixEnd',
    'fixedStartShadow',
    'fixedEndShadow',
    'offsetFixedStartShadow',
    'offsetFixedEndShadow',
    'zIndex',
    'zIndexReverse',
    'allColsFixedLeft',
    'appendNode',
    'additionalProps',
    'rowType',
    'isSticky',
  ] as any,
  setup(props, { slots }) {
    const tableContext = useInjectTableContext()
    const perfRecord = useInjectPerfContext()
    const [getHovering, onHover] = useHoverState(tableContext)

    // Plain getters (no computed bookkeeping): these are cheap column-level
    // facts read once per render.
    const isFixStart = toRef(() => typeof props.fixStart === 'number' && !tableContext.allColumnsFixedLeft)

    const isFixEnd = toRef(() => typeof props.fixEnd === 'number' && !tableContext.allColumnsFixedLeft)

    // Computed, so scrolling re-renders a cell only when its shadow shows or hides. Created
    // on demand: just the cells next to the scrolling columns can have a shadow.
    let startShadowMemo: ComputedRef<boolean> | undefined
    let endShadowMemo: ComputedRef<boolean> | undefined

    const showFixStartShadow = toRef(() => {
      if (!props.fixedStartShadow || !isFixStart.value) {
        return false
      }
      startShadowMemo ??= computed(() => {
        const [absScroll = 0] = tableContext.scrollInfo || []
        return absScroll - (props.offsetFixedStartShadow || 0) >= 1
      })
      return startShadowMemo.value
    })

    const showFixEndShadow = toRef(() => {
      if (!props.fixedEndShadow || (!isFixStart.value && !isFixEnd.value)) {
        return false
      }
      endShadowMemo ??= computed(() => {
        const [absScroll = 0, scrollRange = 0] = tableContext.scrollInfo || []
        return scrollRange - absScroll - (props.offsetFixedEndShadow || 0) > 1
      })
      return endShadowMemo.value
    })

    // ====================== Render Memo ======================
    // The expensive part of a cell is the user `render` / `bodyCell` (`headerCell`)
    // call. Without memoization every unrelated ancestor re-render (e.g. toggling
    // table `loading`) re-runs them for every cell. We cache the produced child
    // node and only recompute when the inputs that actually feed the render change.
    // This mirrors rc-table's `useCellRender` + `React.memo(Cell)` behavior.
    const renderContent = (): CellContent => {
      const { record, dataIndex, index, renderIndex, render } = props
      const [rawChildNode, legacyCellProps] = resolveCellRender({
        record,
        dataIndex,
        renderIndex: renderIndex ?? index ?? 0,
        children: props.children ?? slots?.default?.(),
        render,
        perfRecord,
      })
      return { rawChildNode, legacyCellProps }
    }

    const getRenderCell = () => {
      if (!props.column) {
        return undefined
      }
      return props.rowType === 'header'
        ? tableContext.headerCell
        : props.rowType === 'body'
          ? tableContext.bodyCell
          : undefined
    }

    // Returns `undefined` when `bodyCell` / `headerCell` leaves the cell as it is.
    const renderCustomContent = (getText: () => any) => {
      const renderCell = getRenderCell() as ((ctx: any) => any) | undefined
      if (!renderCell) {
        return undefined
      }
      // In the body `column` is reactive and stays the same object, see `useCellColumns`.
      // The header gets a new one with each column update, for just one cell per column.
      const { column, record, rowType, index, renderIndex, colIndex } = props
      const isHeader = rowType === 'header'
      const context: Record<string, any> = {
        column,
        index: isHeader ? (colIndex ?? 0) : (renderIndex ?? index ?? 0),
        // Read lazily: inline columns come with a new `render`, which often returns a new
        // node. That only matters to a `bodyCell` that uses `text`.
        get text() {
          return getText()
        },
      }
      if (!isHeader) {
        context.record = record
      }
      const node = renderCell(context)
      if (Array.isArray(node)) {
        const filteredNodes = filterEmpty(node)
        return filteredNodes.length > 0 ? filteredNodes : undefined
      }
      return node ?? undefined
    }

    let readContent: () => CellContent

    if (typeof props.shouldCellUpdate === 'function') {
      // Explicit opt-out: recompute only when `shouldCellUpdate(next, prev)` allows
      // it (compared by record), gating every other input as well. Computed lazily
      // during render so slot invocations stay inside the render phase.
      let dirty = true
      let cached: CellContent
      const tick = shallowRef(0)
      watch(
        [
          () => props.record,
          () => props.dataIndex,
          () => props.index,
          () => props.renderIndex,
          () => props.render,
          () => props.rowType,
          () => props.children,
          () => tableContext.flattenColumns,
          () => tableContext.bodyCell,
          () => tableContext.headerCell,
        ],
        (next, prev) => {
          const nextRecord = next[0]
          const prevRecord = prev[0]
          if (props.shouldCellUpdate && !props.shouldCellUpdate(nextRecord, prevRecord)) {
            return
          }
          dirty = true
          tick.value += 1
        },
      )
      readContent = () => {
        // Subscribe the render effect to recompute decisions.
        void tick.value
        if (dirty || !cached) {
          const content = renderContent()
          cached = {
            ...content,
            rawChildNode: renderCustomContent(() => content.rawChildNode) ?? content.rawChildNode,
          }
          dirty = false
        }
        return cached
      }
    }
    else {
      // Default path: a computed auto-tracks the reactive state actually read while
      // rendering (record fields, slot deps, ...), so it never goes stale yet skips
      // recomputation when nothing relevant changed.
      let contentFresh = false
      const createContentMemo = () => computed<CellContent>((prev) => {
        contentFresh = true
        const next = renderContent()
        // A new `render` with the same result is no change for `bodyCell`
        return prev
          && Object.is(prev.rawChildNode, next.rawChildNode)
          && !prev.legacyCellProps
          && !next.legacyCellProps
          ? prev
          : next
      })
      let contentMemo = createContentMemo()
      // A record that isn't reactive may have been changed in place, which the memo can't
      // see. So whenever `bodyCell` runs again, the content it goes with is read again too,
      // unless that has just happened.
      const refreshContent = () => {
        if (!contentFresh) {
          contentMemo = createContentMemo()
        }
      }
      let hasCellProps = false
      let customMemo: ComputedRef<{ node: any }> | undefined
      // Vue may run this before the render, to find out whether one is needed. The new object
      // makes sure that it is: the content may differ even if `bodyCell` returns the same.
      const createCustomMemo = () => computed(() => {
        let running = true
        const node = renderCustomContent(() => {
          if (running) {
            refreshContent()
          }
          return contentMemo.value.rawChildNode
        })
        running = false
        if (node === undefined || hasCellProps) {
          refreshContent()
        }
        return { node }
      })
      readContent = () => {
        let content = contentMemo.value
        // Most cells have no `bodyCell`, so don't create the second computed for them
        if (getRenderCell()) {
          customMemo ??= createCustomMemo()
          const { node } = customMemo.value
          content = contentMemo.value
          hasCellProps = !!content.legacyCellProps
          content = { ...content, rawChildNode: node ?? content.rawChildNode }
        }
        contentFresh = false
        return content
      }
    }

    return () => {
      const {
        component: Component = 'td',
        ellipsis,
        scope,
        prefixCls,
        className,
        style,
        align,
        record,
        index,
        rowType,
        colSpan,
        rowSpan,
        hoverRowSpan,
        fixStart,
        fixEnd,
        fixedStartShadow,
        fixedEndShadow,
        zIndex,
        zIndexReverse,
        additionalProps = {},
        isSticky,
        appendNode,
      } = toRaw(props)
      const cellPrefixCls = `${prefixCls}-cell`
      const mergedAppendNode = appendNode ?? slots?.appendNode?.()
      const { rawChildNode, legacyCellProps } = readContent()
      const fixedStyle: CSSProperties = {}
      if (isFixStart.value) {
        fixedStyle.insetInlineStart = getStylePxValue(fixStart as number)
        fixedStyle['--z-offset' as any] = zIndex
        fixedStyle['--z-offset-reverse' as any] = zIndexReverse
      }
      if (isFixEnd.value) {
        fixedStyle.insetInlineEnd = getStylePxValue(fixEnd as number)
        fixedStyle['--z-offset' as any] = zIndex
        fixedStyle['--z-offset-reverse' as any] = zIndexReverse
      }

      const mergedColSpan = legacyCellProps?.colSpan ?? additionalProps.colSpan ?? colSpan ?? 1
      const mergedRowSpan = legacyCellProps?.rowSpan ?? additionalProps.rowSpan ?? rowSpan ?? 1
      const mergedHoverRowSpan = legacyCellProps?.rowSpan ?? hoverRowSpan ?? mergedRowSpan

      const hovering = getHovering(index!, mergedHoverRowSpan)

      const onMouseEnter = (event: MouseEvent) => {
        if (record) {
          onHover(index!, index! + mergedHoverRowSpan - 1)
        }
        callHandler(additionalProps.onMouseEnter, event)
      }

      const onMouseLeave = (event: MouseEvent) => {
        if (record) {
          // The browser reports leaving a cell before entering the next one, and Vue renders in
          // between. Within a row, the next cell hovers the same row again, so give it the
          // chance to: a deferred reset is dropped by the next `onHover`.
          onHover(-1, -1, isMovingInRow(event))
        }
        callHandler(additionalProps.onMouseLeave, event)
      }

      if (mergedColSpan === 0 || mergedRowSpan === 0) {
        return null
      }

      let mergedChildNode: any = rawChildNode

      const title = additionalProps.title ?? getTitleFromCellRenderChildren({
        rowType,
        ellipsis,
        children: mergedChildNode,
      })

      const additionalClassName = additionalProps.className || additionalProps.class
      const mergedClassName = clsx(
        cellPrefixCls,
        className,
        {
          [`${cellPrefixCls}-fix`]: isFixStart.value || isFixEnd.value,
          [`${cellPrefixCls}-fix-start`]: isFixStart.value,
          [`${cellPrefixCls}-fix-end`]: isFixEnd.value,
          [`${cellPrefixCls}-fix-start-shadow`]: fixedStartShadow,
          [`${cellPrefixCls}-fix-start-shadow-show`]: showFixStartShadow.value,
          [`${cellPrefixCls}-fix-end-shadow`]: fixedEndShadow,
          [`${cellPrefixCls}-fix-end-shadow-show`]: showFixEndShadow.value,
          [`${cellPrefixCls}-ellipsis`]: ellipsis,
          [`${cellPrefixCls}-with-append`]: mergedAppendNode,
          [`${cellPrefixCls}-fix-sticky`]: (isFixStart.value || isFixEnd.value) && isSticky,
          [`${cellPrefixCls}-row-hover`]: !legacyCellProps && hovering,
        },
        additionalClassName,
        legacyCellProps?.className,
      )

      const alignStyle: CSSProperties = {}
      if (align) {
        alignStyle.textAlign = align as any
      }

      const mergedStyle: CSSProperties = {
        ...legacyCellProps?.style,
        ...fixedStyle,
        ...alignStyle,
        ...additionalProps.style,
        ...style,
      }

      if (typeof mergedChildNode === 'object' && !Array.isArray(mergedChildNode) && !isVNode(mergedChildNode)) {
        mergedChildNode = null
      }

      if (ellipsis && (fixedStartShadow || fixedEndShadow)) {
        mergedChildNode = <span class={`${cellPrefixCls}-content`}>{mergedChildNode}</span>
      }
      return (
        <Component
          {...omitClassName(legacyCellProps)}
          {...omitClassName(additionalProps)}
          class={mergedClassName}
          style={mergedStyle}
          title={title}
          scope={scope}
          onMouseenter={tableContext.rowHoverable ? onMouseEnter : undefined}
          onMouseleave={tableContext.rowHoverable ? onMouseLeave : undefined}
          colSpan={mergedColSpan !== 1 ? mergedColSpan : null}
          rowSpan={mergedRowSpan !== 1 ? mergedRowSpan : null}
        >
          {mergedAppendNode}
          {mergedChildNode}
        </Component>
      )
    }
  },
})

export default Cell as any
