import type { ColumnType, DataIndex, Key } from '../interface'
import { isRef } from 'vue'

const INTERNAL_KEY_PREFIX = 'VC_TABLE_KEY'

function toArray<T>(arr: T | readonly T[]): T[] {
  if (arr === undefined || arr === null) {
    return []
  }
  return (Array.isArray(arr) ? arr : [arr]) as T[]
}

export interface GetColumnKeyColumn<T = any> {
  key?: Key
  dataIndex?: DataIndex<T>
}

export function getColumnsKey<T = any>(columns: readonly GetColumnKeyColumn<T>[]) {
  const columnKeys: Key[] = []
  const keys: Record<PropertyKey, boolean> = {}

  columns.forEach((column) => {
    const { key, dataIndex } = column || {}

    let mergedKey = key || toArray(dataIndex).join('-') || INTERNAL_KEY_PREFIX
    while (keys[mergedKey as string]) {
      mergedKey = `${mergedKey}_next`
    }
    keys[mergedKey as string] = true

    columnKeys.push(mergedKey)
  })

  return columnKeys
}

export function validNumberValue(value: any) {
  return typeof value === 'number' && !Number.isNaN(value)
}

/**
 * For props spread next to a `class` that already includes their `className`.
 * The server would render both, and the browser only keeps the first `class` attribute.
 */
export function omitClassName<T extends Record<string, any> | undefined>(props: T): T {
  if (!props || !('className' in props)) {
    return props
  }
  const { className, ...restProps } = props
  return restProps as T
}

function isObject(value: unknown) {
  return !!value && typeof value === 'object'
}

/** Whether the body depends on more of a column than the values of its own fields. */
export function needsReactive({ className, ellipsis, ...rest }: ColumnType<any>) {
  return isObject(className) || isObject(ellipsis) || Object.values(rest).some(isRef)
}
