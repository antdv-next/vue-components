import type { Ref } from 'vue'
import type useRowInfo from '../hooks/useRowInfo'
import type { CellPropsCache } from './cellProps'
import type { BodyRowProps } from './interface'
import type { RowVersion } from './useRowVersion'
import useRecordFollower from './useRecordFollower'

/** `useRowVersion` for Vapor, where the parts of a row update on their own. */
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
      followRow()
    },
    followExpandedRow: followRow,
  }
}
