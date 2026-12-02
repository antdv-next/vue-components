import type { InjectionKey } from 'vue'
import { inject, provide } from 'vue'

export interface FocusBoundaryContextProps {
  registerAllowedElement: (element: HTMLElement) => VoidFunction
}

// Use a global symbol so the provider (e.g. `@v-c/drawer`) and the consumer
// (e.g. `@v-c/trigger`) still share the context when they resolve different
// copies of `@v-c/util`.
const FocusBoundaryContextKey: InjectionKey<FocusBoundaryContextProps | null> = Symbol.for('@v-c/util/FocusBoundaryContext')

export function useFocusBoundaryProvider(props: FocusBoundaryContextProps) {
  provide(FocusBoundaryContextKey, props)
}

export function useFocusBoundary() {
  return inject(FocusBoundaryContextKey, null)
}
