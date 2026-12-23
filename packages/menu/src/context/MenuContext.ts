import type { CSSMotionProps } from '@v-c/util/dist/utils/transition'
import type { InjectionKey, Ref } from 'vue'
import type {
  BuiltinPlacements,
  MenuClickEventHandler,
  MenuMode,
  PopupRender,
  RenderIconType,
  SubMenuProps,
  TriggerSubMenuAction,
} from '../interface.ts'
import { computed, inject, provide } from 'vue'

export interface MenuContextProps {
  prefixCls: string
  classes?: SubMenuProps['classes']
  styles?: SubMenuProps['styles']
  rootClass?: string
  openKeys: string[]
  rtl?: boolean

  // Mode
  mode: MenuMode

  // Disabled
  disabled?: boolean
  // Used for overflow only. Prevent hidden node trigger open
  overflowDisabled?: boolean

  // Active
  activeKey: string
  onActive: (key: string) => void
  onInactive: (key: string) => void

  // Selection
  selectedKeys: string[]

  // Level
  inlineIndent: number

  // Motion
  motion?: CSSMotionProps
  defaultMotions?: Partial<{ [key in MenuMode | 'other']: CSSMotionProps }>

  // Popup
  subMenuOpenDelay: number
  subMenuCloseDelay: number
  forceSubMenuRender?: boolean
  builtinPlacements?: BuiltinPlacements
  triggerSubMenuAction?: TriggerSubMenuAction

  popupRender?: PopupRender

  // Icon
  itemIcon?: RenderIconType
  expandIcon?: RenderIconType

  // Function
  onItemClick: MenuClickEventHandler
  onOpenChange: (key: string, open: boolean) => void
  getPopupContainer: (node: HTMLElement) => HTMLElement
  /**
   * Keyboard handler shared with popup lists. React portals bubble events
   * through the component tree, Vue teleports do not, so popup lists need the
   * same listener as the root list.
   */
  onInternalKeyDown?: (e: KeyboardEvent) => void
}

const MenuContextKey: InjectionKey<Ref<MenuContextProps>> = Symbol('MenuContextKey')

function mergeProps(origin: MenuContextProps, target: Partial<MenuContextProps>): MenuContextProps {
  // Copy descriptors: a spread would read the state getters of the root context
  // and subscribe every level to them.
  const clone = Object.defineProperties({}, Object.getOwnPropertyDescriptors(origin)) as MenuContextProps

  Object.keys(target).forEach((key) => {
    const value = (target as any)[key]
    if (value !== undefined) {
      Object.defineProperty(clone, key, { value, configurable: true, enumerable: true, writable: true })
    }
  })

  return clone
}

export function useMenuContext() {
  return inject(MenuContextKey, null)
}

export function useMenuContextProvider(context: Ref<MenuContextProps>) {
  provide(MenuContextKey, context)
}

/** Hands the context of the parent on to the children, with what `getValues` returns instead. `undefined` keeps a value. */
export function useInheritableContextProvider(getValues: () => Partial<MenuContextProps>) {
  const context = useMenuContext()
  useMenuContextProvider(computed(() => mergeProps((context?.value ?? {}) as MenuContextProps, getValues())))
}
