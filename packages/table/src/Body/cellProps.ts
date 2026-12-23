import type useRowInfo from '../hooks/useRowInfo'
import type { ColumnType, CustomizeComponent } from '../interface'
import renderAppendNode from './appendNode'

export const EMPTY_CELL_PROPS: Record<string, any> = Object.freeze({}) as Record<string, any>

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
export function isNativeCell(component: CustomizeComponent | undefined) {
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
export function reuseCellProps(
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
  const { columnsKey, nestExpandable, expandable } = rowInfo
  const tableContext = rowInfo.tableContext
  const {
    fixedInfoList,
    expandIconColumnIndex,
  } = tableContext

  const key = columnsKey.value[colIndex]
  const fixedInfo = fixedInfoList[colIndex]

  let appendCellNode: any
  if (colIndex === (expandIconColumnIndex || 0) && nestExpandable.value) {
    appendCellNode = renderAppendNode(rowInfo, record, indent)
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
