import type { InjectionKey, Ref } from 'vue'
import { computed, inject, provide, ref } from 'vue'

const EmptyList: string[] = []

// ========================= Path Register =========================
export interface PathRegisterContextProps {
  registerPath: (key: string, keyPath: string[]) => void
  unregisterPath: (key: string, keyPath: string[]) => void
}

const PathRegisterContextKey: InjectionKey<PathRegisterContextProps> = Symbol('PathRegisterContext')

export function useMeasure() {
  return inject(PathRegisterContextKey, null)
}

export function useMeasureProvider(context: PathRegisterContextProps) {
  provide(PathRegisterContextKey, context)
}

// ========================= Path Tracker ==========================

const PathTrackerContextKey: InjectionKey<Ref<(string | undefined)[]>> = Symbol('PathTrackerContext')

export function useFullPath(eventKey?: Ref<string | undefined>) {
  const parentKeyPath = inject(PathTrackerContextKey, ref<(string | undefined)[]>(EmptyList))
  return computed(() => {
    return eventKey !== undefined ? [...parentKeyPath.value, eventKey.value] : parentKeyPath.value
  })
}

export function usePathTrackerProvider(keyPath: Ref<(string | undefined)[]>) {
  provide(PathTrackerContextKey, keyPath)
}

// =========================== Path User ===========================
export interface PathUserContextProps {
  isSubPathKey: (pathKeys: string[], eventKey: string) => boolean
}

const PathUserContextKey: InjectionKey<PathUserContextProps> = Symbol('PathUserContext')

export function usePathUserContextProvider(context: PathUserContextProps) {
  provide(PathUserContextKey, context)
}

export function usePathUserContext() {
  return inject(PathUserContextKey, {
    isSubPathKey: () => false,
  })
}
