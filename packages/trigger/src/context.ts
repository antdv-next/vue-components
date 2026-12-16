import type { PortalProps } from '@v-c/portal'
import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { CSSProperties, InjectionKey, Ref } from 'vue'
import type { TriggerProps } from './index'
import type {
  AlignType,
  ArrowTypeOuter,
  BuildInPlacements,
} from './interface'
import { computed, defineComponent, inject, provide } from 'vue'
// ===================== Nest =====================
export interface TriggerContextProps {
  registerSubPopup: (id: string, node: HTMLElement | null) => void
}

// Use global symbols so nested triggers still share the context when they
// resolve different copies of `@v-c/trigger`.
// https://github.com/antdv-next/vue-components/issues/150
const TriggerContextKey: InjectionKey<Ref<TriggerContextProps>> = Symbol.for('@v-c/trigger/TriggerContext')

export function useTriggerContext() {
  return inject(TriggerContextKey, undefined)
}

export const TriggerContextProvider = defineComponent<TriggerContextProps>(
  (props, { slots }) => {
    provide(TriggerContextKey, computed(() => props))
    return () => {
      return slots?.default?.()
    }
  },
  {
    props: ['registerSubPopup'],
  },
)

// ==================== Unique ====================
export interface UniqueShowOptions {
  id: string
  popup: TriggerProps['popup']
  target: HTMLElement
  delay: number
  prefixCls?: string
  popupClassName?: string
  uniqueContainerClassName?: string
  uniqueContainerStyle?: CSSProperties
  popupStyle?: CSSProperties
  popupPlacement?: string
  builtinPlacements?: BuildInPlacements
  popupAlign?: AlignType
  zIndex?: number
  mask?: boolean
  maskClosable?: boolean
  popupMotion?: CSSMotionProps
  maskMotion?: CSSMotionProps
  arrow?: ArrowTypeOuter
  getPopupContainer?: TriggerProps['getPopupContainer']
  getPopupClassNameFromAlign?: (align: AlignType) => string
  onEsc?: PortalProps['onEsc']
}

export interface UniqueContextProps {
  show: (options: UniqueShowOptions, isOpen: () => boolean) => void
  /** With `id` only the trigger of the latest `show` can close the popup. */
  hide: (delay: number, id?: string) => void
  /**
   * Refresh the options of the trigger that owns the popup, without touching its
   * open state. Optional since the context can come from an older copy of the package.
   */
  update?: (options: UniqueShowOptions) => void
  /**
   * Close the popup of a trigger which unmounts, unless another one took it over.
   * Optional for the same reason as `update`.
   */
  release?: (id: string) => void
}

export const UniqueContextKey: InjectionKey<UniqueContextProps> = Symbol.for('@v-c/trigger/UniqueContext')

export function useUniqueContext() {
  return inject(UniqueContextKey, undefined)
}

export const UniqueContextProvider = defineComponent<UniqueContextProps>(
  (props, { slots }) => {
    provide(UniqueContextKey, props)
    return () => {
      return slots?.default?.()
    }
  },
  {
    props: ['show', 'hide', 'update', 'release'],
  },
)
