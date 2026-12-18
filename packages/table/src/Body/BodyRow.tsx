import type { ComputedRef, CSSProperties, Ref } from 'vue'
import type { FlattenData } from '../hooks/useFlattenRecords'
import type { ColumnType, CustomizeComponent } from '../interface'
import type { TableProps } from '../Table'
import { clsx } from '@v-c/util'
import { computed, defineComponent, isReactive, ref, toRaw, toRef, watchEffect } from 'vue'
import Cell from '../Cell'
import { provideRowHover } from '../Cell/useHoverState'
import useRowInfo from '../hooks/useRowInfo'
import { computedExpandedClassName } from '../utils/expandUtil'
import { omitClassName } from '../utils/valueUtil'
import ExpandedRow from './ExpandedRow'

export interface BodyRowProps<RecordType> {
  record: RecordType
  index: number
  renderIndex: number
  className?: string
  style?: CSSProperties
  classNames: NonNullable<TableProps['classNames']>['body']
  styles: NonNullable<TableProps['styles']>['body']
  rowComponent: CustomizeComponent
  cellComponent: CustomizeComponent
  scopeCellComponent: CustomizeComponent
  indent?: number
  rowKey: string | number
  rowKeys?: (string | number)[]
  expandedRowInfo?: {
    offset: number
    colSpan: number
    sticky: number
  }
  /** Stable ref to the row list; its value is replaced whenever the table data is. */
  flattenData?: Ref<FlattenData<RecordType>[]>
}

const EMPTY_CELL_PROPS: Record<string, any> = Object.freeze({}) as Record<string, any>

interface CellPropsEntry {
  /** A removed column may still call its handlers while unmounting, so never retarget those. */
  columnKey: any
  /** Whether the cell is a native tag, see `isNativeCell`. */
  native: boolean
  /** What Cell receives. For a native cell, event handlers are proxies that call `handlers`. */
  props: Record<string, any>
  /** The latest event handlers returned by `onCell`. Empty for a custom cell component. */
  handlers: Record<string, (...args: any[]) => any>
}

/** Last cell props handed to each Cell, by column index. One per row (or virtual cell). */
export type CellPropsCache = (CellPropsEntry | undefined)[]

// The values of `onCell`'s result that Vue reads into: users may mutate them in place, so
// they are copied into the snapshot and compared by content. Other values go by identity.
const NESTED_CELL_PROPS = new Set(['style', 'class', 'className'])

// Vue reads into nested arrays of `class` / `style` objects, and into a style value that is
// an array of fallbacks. Don't go deeper: other values may be anything, even circular.
function snapshotNested(value: any): any {
  if (Array.isArray(value)) {
    // Unlike `map`, fills the holes of a sparse array, so that filling one is noticed
    return Array.from(value, snapshotNested)
  }
  if (!value || typeof value !== 'object') {
    return value
  }
  const copy: Record<string, any> = {}
  // Like Vue, include inherited keys
  for (const key in value) {
    copy[key] = Array.isArray(value[key]) ? [...value[key]] : value[key]
  }
  return copy
}

function isSameNestedValue(prev: any, next: any) {
  return Array.isArray(prev) && Array.isArray(next)
    ? prev.length === next.length && prev.every((item, i) => Object.is(item, next[i]))
    : Object.is(prev, next)
}

function isSameNested(prev: any, next: any): boolean {
  if (!prev || !next || typeof prev !== 'object' || typeof next !== 'object') {
    return Object.is(prev, next)
  }
  if (Array.isArray(prev) || Array.isArray(next)) {
    return Array.isArray(prev)
      && Array.isArray(next)
      && prev.length === next.length
      && prev.every((item, i) => isSameNested(item, next[i]))
  }
  return isSameRecord(prev, next, isSameNestedValue)
}

function isSameRecord(
  prev: Record<string, any>,
  next: Record<string, any>,
  isSameValue: (prev: any, next: any, key: string) => boolean,
) {
  const prevKeys = Object.keys(prev)
  return prevKeys.length === Object.keys(next).length
    && prevKeys.every(key =>
      Object.prototype.hasOwnProperty.call(next, key) && isSameValue(prev[key], next[key], key))
}

// On a native cell, functions named `on*` are event listeners: replacing one doesn't need a
// render. A custom cell component receives them as props and may read, keep or compare
// them, so it gets the real functions and renders again when they change.
function isNativeCell(component: CustomizeComponent | undefined) {
  return typeof component === 'string'
}

function isEventHandler(key: string, value: any) {
  return typeof value === 'function' && /^on[A-Z]/.test(key)
}

function isSameCellProp(prev: any, next: any, key: string) {
  return NESTED_CELL_PROPS.has(key) ? isSameNested(prev, next) : Object.is(prev, next)
}

function isSameNativeCellProp(prev: any, next: any, key: string) {
  // `onCell` usually creates its handlers on every call. The proxy Cell holds stays the same.
  return (isEventHandler(key, prev) && isEventHandler(key, next)) || isSameCellProp(prev, next, key)
}

/**
 * Whether Cell can keep the props it has for this `onCell` result. If so, its event
 * handlers are pointed at the new ones, which needs no render.
 */
function reuseCellProps(
  entry: CellPropsEntry | undefined,
  columnKey: any,
  next: Record<string, any>,
  native: boolean,
) {
  if (entry && (entry.columnKey !== columnKey || entry.native !== native)) {
    return false
  }
  if (!isSameRecord(entry?.props ?? EMPTY_CELL_PROPS, next, native ? isSameNativeCellProp : isSameCellProp)) {
    return false
  }
  if (entry) {
    Object.keys(entry.handlers).forEach((key) => {
      entry.handlers[key] = next[key]
    })
  }
  return true
}

// Give Cell a stable props object while the values are unchanged, so it can skip
// re-rendering, and a new one as soon as any value changes. Comparing against our own
// snapshot (not `onCell`'s object) also catches an `onCell` that returns the same object
// with mutated values, and keeps an `onCell` returning fresh-but-equal objects stable.
function stabilizeCellProps(
  cache: CellPropsCache,
  colIndex: number,
  columnKey: any,
  next: Record<string, any>,
  native: boolean,
) {
  if (next === EMPTY_CELL_PROPS) {
    cache[colIndex] = undefined
    return next
  }
  const prev = cache[colIndex]
  if (prev && reuseCellProps(prev, columnKey, next, native)) {
    return prev.props
  }
  const props = { ...next }
  const handlers: CellPropsEntry['handlers'] = {}
  Object.keys(props).forEach((key) => {
    if (NESTED_CELL_PROPS.has(key)) {
      props[key] = snapshotNested(props[key])
    }
    else if (native && isEventHandler(key, props[key])) {
      handlers[key] = props[key]
      props[key] = (...args: any[]) => handlers[key]!(...args)
    }
  })
  cache[colIndex] = { columnKey, native, props, handlers }
  return props
}

export function getCellProps<RecordType>(
  rowInfo: ReturnType<typeof useRowInfo<RecordType>>,
  record: RecordType,
  column: ColumnType<RecordType>,
  colIndex: number,
  indent: number,
  index: number,
  component: CustomizeComponent | undefined,
  rowKeys: (string | number)[] = [],
  expandedRowOffset = 0,
  cellPropsCache: CellPropsCache = [],
) {
  const { columnsKey, nestExpandable, expanded, hasNestChildren, expandable } = rowInfo
  const tableContext = rowInfo.tableContext
  const {
    prefixCls,
    fixedInfoList,
    expandIconColumnIndex,
    indentSize,
    expandIcon,
    onTriggerExpand,
  } = tableContext

  const key = columnsKey.value[colIndex]
  const fixedInfo = fixedInfoList[colIndex]

  let appendCellNode: any
  if (colIndex === (expandIconColumnIndex || 0) && nestExpandable.value) {
    appendCellNode = (
      <>
        <span
          style={{ paddingLeft: `${indentSize * indent}px` }}
          class={`${prefixCls}-row-indent indent-level-${indent}`}
        />
        {expandIcon({
          prefixCls,
          expanded: expanded.value,
          expandable: hasNestChildren.value,
          record,
          onExpand: onTriggerExpand,
        })}
      </>
    )
  }

  // Never mutate `onCell`'s result: it is copied below when `rowSpan` is patched, and
  // `stabilizeCellProps` hands Cell its own snapshot.
  let additionalCellProps: Record<string, any> = column.onCell?.(record, index) ?? EMPTY_CELL_PROPS

  let hoverRowSpan: number | undefined
  if (expandedRowOffset && expandable.value && colIndex < expandedRowOffset) {
    const { rowSpan = 1 } = additionalCellProps
    if (rowSpan) {
      hoverRowSpan = rowSpan
      let expandedCount = 0
      // Read lazily: only rows in this branch need to depend on the expanded keys.
      const expandedKeys = tableContext.expandedKeys
      for (let i = index; i < index + rowSpan; i += 1) {
        if (expandedKeys.has(rowKeys[i])) {
          expandedCount += 1
        }
      }
      additionalCellProps = { ...additionalCellProps, rowSpan: rowSpan + expandedCount }
    }
  }

  return {
    key,
    fixedInfo,
    appendCellNode,
    additionalCellProps: stabilizeCellProps(cellPropsCache, colIndex, key, additionalCellProps, isNativeCell(component)),
    hoverRowSpan,
  }
}

const BodyRow = defineComponent<BodyRowProps<any>>({
  name: 'TableBodyRow',
  props: [
    'record',
    'index',
    'renderIndex',
    'className',
    'style',
    'classNames',
    'styles',
    'rowComponent',
    'cellComponent',
    'scopeCellComponent',
    'indent',
    'rowKey',
    'rowKeys',
    'expandedRowInfo',
    'flattenData',
  ] as any,
  setup(props) {
    // Keep the expanded row mounted after it has been expanded
    const expandedRef = ref(false)

    const rowIndex = toRef(() => props.index)
    const rowInfo = useRowInfo(
      toRef(() => props.record),
      toRef(() => props.rowKey),
      rowIndex,
      toRef(() => props.indent || 0),
    )
    // One hover memo per row, shared by every cell of the row.
    provideRowHover(rowIndex, rowInfo.tableContext)
    const cellPropsCache: CellPropsCache = []

    // A row skips re-rendering while its record keeps its identity, but `onCell` may read
    // values Vue can't track, such as a plain record mutated before the data array is
    // replaced. So each data replacement re-checks `onCell`, and the row only re-renders if
    // a result changed. New handlers of native cells are applied here without a render.
    const createOnCellVersion = () => {
      let version = 0
      let initialized = false
      return computed(() => {
        // Subscribe to data replacement.
        void props.flattenData?.value
        // The render that creates this computed has just filled the cache.
        if (!initialized) {
          initialized = true
          return version
        }
        // With `expandedRowOffset`, rows get new `rowKeys` and re-render anyway.
        if (!props.expandedRowInfo?.offset) {
          const changed = rowInfo.tableContext.flattenColumns.some((column: ColumnType<any>, colIndex) =>
            column.onCell && !reuseCellProps(
              cellPropsCache[colIndex],
              rowInfo.columnsKey.value[colIndex],
              column.onCell(props.record, props.index) ?? EMPTY_CELL_PROPS,
              isNativeCell(column.rowScope ? props.scopeCellComponent : props.cellComponent),
            ))
          if (changed) {
            version += 1
          }
        }
        return version
      })
    }
    let onCellVersion: ComputedRef<number> | undefined

    // The same holds for what the row renders from its record outside the cells: whether it
    // has children or can expand (its expand icon), the expanded row class, and the expanded
    // content. Each data replacement re-checks those values against the last render.
    const readRecordState = () => {
      const { expandableType, expandedRowClassName, forceRender } = rowInfo.tableContext
      const supportExpand = rowInfo.rowSupportExpand.value
      return {
        nest: expandableType === 'nest' && rowInfo.hasNestChildren.value,
        supportExpand,
        className: typeof expandedRowClassName === 'function'
          ? computedExpandedClassName(expandedRowClassName, props.record, props.index, props.indent || 0)
          : '',
        // Rendered content can't be compared, so a row that shows it updates, unless Vue
        // tracks what it reads from a reactive record anyway.
        content: supportExpand
          && !isReactive(props.record)
          && !!(forceRender || expandedRef.value || rowInfo.expanded.value),
      }
    }
    let lastRecordState: ReturnType<typeof readRecordState> | undefined
    const createRecordVersion = () => {
      let version = 0
      let initialized = false
      return computed(() => {
        // Subscribe to data replacement.
        void props.flattenData?.value
        if (!initialized) {
          initialized = true
          return version
        }
        const prev = lastRecordState
        const next = readRecordState()
        if (
          !prev
          || next.content
          || next.nest !== prev.nest
          || next.supportExpand !== prev.supportExpand
          || next.className !== prev.className
        ) {
          version += 1
        }
        return version
      })
    }
    let recordVersion: ComputedRef<number> | undefined

    watchEffect(() => {
      if (rowInfo.expanded.value) {
        expandedRef.value = true
      }
    })

    return () => {
      const {
        className,
        style,
        classNames,
        styles,
        record,
        index,
        renderIndex,
        rowKey,
        rowKeys,
        indent = 0,
        rowComponent: RowComponent,
        cellComponent: BodyCellComponent,
        scopeCellComponent,
        expandedRowInfo,
      } = toRaw(props)

      const { tableContext, rowProps, expanded, rowSupportExpand } = rowInfo
      const prefixCls = tableContext.prefixCls
      const flattenColumns = tableContext.flattenColumns
      const expandedRowClassName = tableContext.expandedRowClassName
      const expandedRowRender = tableContext.expandedRowRender
      const forceRender = tableContext.forceRender

      const expandedClsName = computedExpandedClassName(
        expandedRowClassName,
        record,
        index,
        indent,
      )

      const rowPropsStyle = rowProps.value?.style
      const mergedRowStyle = {
        ...(style || {}),
        ...(typeof rowPropsStyle === 'object' ? rowPropsStyle : {}),
        ...(styles?.row || {}),
      }

      const baseRowNode = (
        <RowComponent
          {...omitClassName(rowProps.value)}
          data-row-key={rowKey}
          key={`row-${rowKey}`}
          class={clsx(
            className,
            `${prefixCls}-row`,
            `${prefixCls}-row-level-${indent}`,
            rowProps.value?.className,
            rowProps.value?.class,
            classNames?.row,
            { [expandedClsName]: indent >= 1 },
          )}
          style={mergedRowStyle}
        >
          {flattenColumns.map((column: ColumnType<any>, colIndex) => {
            const { render, className: columnClassName } = column
            const cellColumn = tableContext.cellColumns[colIndex]
            const CellComponent = column.rowScope ? scopeCellComponent : BodyCellComponent

            const { key, fixedInfo, appendCellNode, additionalCellProps, hoverRowSpan } = getCellProps(
              rowInfo,
              record,
              column,
              colIndex,
              indent,
              index,
              CellComponent,
              rowKeys,
              expandedRowInfo?.offset,
              cellPropsCache,
            )

            const scope = column.rowScope ? column.rowScope : column.title ? 'row' : undefined
            return (
              <Cell
                className={clsx(columnClassName, classNames?.cell)}
                style={styles?.cell}
                ellipsis={column.ellipsis}
                align={column.align}
                component={CellComponent}
                prefixCls={prefixCls}
                key={key}
                record={record}
                index={index}
                renderIndex={renderIndex}
                // Same array while an inline `dataIndex: ['a', 'b']` is equal
                dataIndex={cellColumn.dataIndex}
                render={render}
                shouldCellUpdate={column.shouldCellUpdate}
                scope={scope}
                rowType="body"
                {...fixedInfo}
                additionalProps={additionalCellProps}
                hoverRowSpan={hoverRowSpan}
                column={cellColumn}
                appendNode={appendCellNode}
              />
            )
          })}
        </RowComponent>
      )

      cellPropsCache.length = Math.min(cellPropsCache.length, flattenColumns.length)
      if (flattenColumns.some((column: ColumnType<any>) => column.onCell)) {
        onCellVersion ??= createOnCellVersion()
        void onCellVersion.value
      }
      if (tableContext.expandableType || typeof expandedRowClassName === 'function') {
        lastRecordState = readRecordState()
        recordVersion ??= createRecordVersion()
        void recordVersion.value
      }

      let expandRowNode: any
      if (rowSupportExpand.value && (forceRender || expandedRef.value || expanded.value)) {
        const expandContent = expandedRowRender(
          record,
          index,
          indent + 1,
          expanded.value,
        )
        const computedExpandedRowClassName = computedExpandedClassName(
          expandedRowClassName,
          record,
          index,
          indent,
        )
        expandRowNode = (
          <ExpandedRow
            expanded={expanded.value}
            className={clsx(
              `${prefixCls}-expanded-row`,
              `${prefixCls}-expanded-row-level-${indent + 1}`,
              computedExpandedRowClassName,
            )}
            key={`expanded-row-${rowKey}`}
            prefixCls={prefixCls}
            component={RowComponent}
            cellComponent={BodyCellComponent}
            colSpan={expandedRowInfo?.colSpan ?? flattenColumns.length}
            stickyOffset={expandedRowInfo?.sticky}
            isEmpty={false}
          >
            {expandContent}
          </ExpandedRow>
        )
      }

      if (expandRowNode) {
        return (
          <>
            {baseRowNode}
            {expandRowNode}
          </>
        )
      }

      return <>{baseRowNode}</>
    }
  },
})

export default BodyRow
