import type { ColumnType, Key } from '../interface'
import { isProxy, isRef, isVNode, reactive } from 'vue'

// Enough for `filters` or a nested config object. Also ends the comparison of circular values.
const MAX_COMPARE_DEPTH = 5

function isPlainObject(value: any): value is Record<PropertyKey, any> {
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Compare plain objects and arrays by content, and everything else by identity.
 *
 * Reactive objects also go by identity: cells subscribe to the object they read, so they
 * must get the new one even if it is equal for now.
 */
function isSameValue(prev: any, next: any, depth = 0): boolean {
  if (Object.is(prev, next)) {
    return true
  }
  if (
    depth >= MAX_COMPARE_DEPTH
    || !prev
    || !next
    || typeof prev !== 'object'
    || typeof next !== 'object'
    || isProxy(prev)
    || isProxy(next)
    || isVNode(prev)
    || isVNode(next)
  ) {
    return false
  }
  if (Array.isArray(prev) || Array.isArray(next)) {
    return Array.isArray(prev)
      && Array.isArray(next)
      && prev.length === next.length
      && prev.every((item, i) => isSameValue(item, next[i], depth + 1))
  }
  if (!isPlainObject(prev) || !isPlainObject(next)) {
    return false
  }
  const prevKeys = Reflect.ownKeys(prev)
  return prevKeys.length === Reflect.ownKeys(next).length
    && prevKeys.every(key =>
      Object.prototype.hasOwnProperty.call(next, key) && isSameValue(prev[key], next[key], depth + 1))
}

interface CellColumn {
  /** The current fields, to compare with without subscribing to them. */
  raw: Record<PropertyKey, any>
  /** What the cells get. */
  column: Record<PropertyKey, any>
}

function createCellColumn(source: ColumnType<any>): CellColumn {
  const raw = { ...source }
  // Deep, so a `bodyCell` can also change a nested field in place, e.g. `column.meta.editing`
  return { raw, column: reactive(raw) }
}

function updateCellColumn({ raw, column }: CellColumn, next: Record<PropertyKey, any>) {
  Reflect.ownKeys(raw).forEach((key) => {
    if (!(key in next)) {
      delete column[key]
    }
  })
  Reflect.ownKeys(next).forEach((key) => {
    if (!(key in raw) || !isSameValue(raw[key], next[key])) {
      // Assigning over a ref would write to the ref, which belongs to the user
      if (isRef(raw[key])) {
        delete column[key]
      }
      column[key] = next[key]
    }
  })
}

/**
 * The columns to hand to the body cells, in the order of `flattenColumns`.
 *
 * `flattenColumns` gets new column objects whenever anything about the columns may have
 * changed, and with inline `columns` that is every parent render. So each column key keeps
 * one reactive object, and only the fields that really changed are written to it. A cell
 * depends on just the fields its `bodyCell` reads: it refreshes when one of them changes,
 * and ignores the others, such as a new `render`, `onCell` or generated title.
 */
export default function useCellColumns() {
  let cache = new Map<Key, CellColumn>()
  let lastColumns: readonly ColumnType<any>[] | undefined
  let cellColumns: readonly ColumnType<any>[] = []

  // Called wherever the table context is updated, so the context never holds new
  // `flattenColumns` together with the cell columns of the previous ones.
  return (flattenColumns: readonly ColumnType<any>[], columnsKey: readonly Key[]) => {
    if (flattenColumns === lastColumns) {
      return cellColumns
    }
    const nextCache: typeof cache = new Map()
    cellColumns = flattenColumns.map((column, index) => {
      const key = columnsKey[index]!
      let cellColumn = cache.get(key)
      if (cellColumn) {
        updateCellColumn(cellColumn, column)
      }
      else {
        cellColumn = createCellColumn(column)
      }
      nextCache.set(key, cellColumn)
      return cellColumn.column
    })
    cache = nextCache
    lastColumns = flattenColumns
    return cellColumns
  }
}
