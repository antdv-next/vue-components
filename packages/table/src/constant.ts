export const EXPAND_COLUMN = {} as const

export const INTERNAL_HOOKS = 'vc-table-internal-hook'

export const DEFAULT_PREFIX = 'vc-table'

export const EMPTY_DATA: any[] = []

/**
 * Marks a function for `components.body` that reads the data itself. Vapor would create its
 * content anew each time the table passes other data.
 */
export const FOLLOWS_DATA = 'followsData'

export function defaultEmpty() {
  return 'No Data'
}
