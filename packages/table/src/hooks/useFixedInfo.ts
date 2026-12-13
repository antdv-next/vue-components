import type { Ref } from 'vue'
import type { ColumnType, StickyOffsets } from '../interface'
import type { FixedInfo } from '../utils/fixUtil'
import isEqual from '@v-c/util/dist/isEqual'
import { computed, unref } from 'vue'
import { getCellFixedInfo } from '../utils/fixUtil'

export default function useFixedInfo<RecordType>(
  flattenColumns: Ref<readonly ColumnType<RecordType>[]> | readonly ColumnType<RecordType>[],
  stickyOffsets: Ref<StickyOffsets> | StickyOffsets,
) {
  return computed<FixedInfo[]>((prev) => {
    const mergedColumns = unref(flattenColumns) || []
    const mergedOffsets = unref(stickyOffsets) as StickyOffsets
    const next = mergedColumns.map((_, colIndex) =>
      getCellFixedInfo(colIndex, colIndex, mergedColumns, mergedOffsets),
    )
    return prev && isEqual(prev, next) ? prev : next
  })
}
