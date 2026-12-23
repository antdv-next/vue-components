import type { Key } from '@v-c/util/dist/type'
import type { ComputedRef, InjectionKey } from 'vue'
import { inject } from 'vue'

export interface OverflowContextType {
  prefixCls: string
  responsive: boolean
  order: number
  registerSize: (key: Key, width: number | null) => void
  display: boolean

  invalidate: boolean

  // Item Usage
  item?: any
  itemKey?: Key
  className?: string
}

export const OverflowContextKey: InjectionKey<ComputedRef<OverflowContextType | null>> = Symbol('OverflowContext')

export function useInjectOverflowContext() {
  return inject(OverflowContextKey, null)
}
