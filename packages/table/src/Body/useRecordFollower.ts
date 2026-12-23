import type { ComputedRef, Ref } from 'vue'
import type useRowInfo from '../hooks/useRowInfo'
import type { ColumnType } from '../interface'
import type { CellPropsCache } from './cellProps'
import type { BodyRowProps } from './interface'
import { computed, isReactive } from 'vue'
import { computedExpandedClassName } from '../utils/expandUtil'
import { EMPTY_CELL_PROPS, isNativeCell, reuseCellProps } from './cellProps'

/**
 * Lets a row follow a plain record that was changed in place, once the data is replaced.
 * To be called by what renders from the record.
 */
export default function useRecordFollower(
  props: BodyRowProps<any>,
  rowInfo: ReturnType<typeof useRowInfo<any>>,
  cellPropsCache: CellPropsCache,
  expandedRef: Ref<boolean>,
): { followRow: () => void, followOnCell: () => void } {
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

  const followRow = () => {
    const { expandableType, expandedRowClassName } = rowInfo.tableContext
    if (expandableType || typeof expandedRowClassName === 'function') {
      // Read before `lastRecordState` changes: another render may depend on it as well
      void recordVersion?.value
      lastRecordState = readRecordState()
      recordVersion ??= createRecordVersion()
      void recordVersion.value
    }
  }

  const followOnCell = () => {
    if (rowInfo.tableContext.flattenColumns.some((column: ColumnType<any>) => column.onCell)) {
      onCellVersion ??= createOnCellVersion()
      void onCellVersion.value
    }
  }

  return { followRow, followOnCell }
}
