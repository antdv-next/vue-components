import type { ColumnType } from '../../src'
import { ref } from 'vue'

export interface RecordType {
  key: string
  name: string
  age: number
  address: string
  email: string
}

export const data: RecordType[] = Array.from({ length: 30 }, (_, index) => ({
  key: `${index}`,
  name: `Name ${index}`,
  age: 20 + (index % 30),
  address: `Street ${index}, Some City`,
  email: `user${index}@example.com`,
}))

export function useResizeLog() {
  const log = ref<string[]>([])
  const onResizeColumn = (width: number, column: ColumnType<RecordType>) => {
    log.value = [`${String(column.title)} -> ${width}px`, ...log.value].slice(0, 5)
  }
  return { log, onResizeColumn }
}
