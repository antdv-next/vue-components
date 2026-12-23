import type { Ref } from 'vue'
import type useRowInfo from '../hooks/useRowInfo'
import type { CellPropsCache } from './cellProps'
import type { BodyRowProps } from './interface'
import useRecordFollower from './useRecordFollower'

/** One for each part of a row, to be called whenever that renders. */
export interface RowVersion {
  followRow: () => void
  /** Call it last. */
  followCells: () => void
  followExpandedRow: () => void
}

/** Vapor uses `useRowVersion.vapor.ts` in its place. */
export default function useRowVersion(
  props: BodyRowProps<any>,
  rowInfo: ReturnType<typeof useRowInfo<any>>,
  cellPropsCache: CellPropsCache,
  expandedRef: Ref<boolean>,
): RowVersion {
  const { followRow, followOnCell } = useRecordFollower(props, rowInfo, cellPropsCache, expandedRef)
  return {
    followRow,
    followCells: () => {
      followOnCell()
      // A component renders its cells by itself. Otherwise that is part of the same render.
      if (typeof props.rowComponent !== 'string') {
        followRow()
      }
    },
    followExpandedRow: () => {},
  }
}
