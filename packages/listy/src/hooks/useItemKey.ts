import type { Key } from '@v-c/util/dist/type'
import type { RowKey } from '../interface'
import useEvent from '@v-c/util/dist/hooks/useEvent'

export default function useItemKey<T>(getRowKey: () => RowKey<T>) {
  return useEvent((item: T, index: number): Key => {
    const rowKey = getRowKey()
    return typeof rowKey === 'function'
      ? rowKey(item, index)
      : (item[rowKey] as Key)
  })
}
