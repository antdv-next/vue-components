import type { InjectionKey } from 'vue'
import type { MenuProps } from '../interface'
import { inject, provide } from 'vue'

/** What renders the `items` of a menu, at every level. */
export type ItemsContextProps = Pick<MenuProps, 'prefixCls' | '_internalComponents' | 'labelRender' | 'extraRender' | 'iconRender'>

const ItemsContextKey: InjectionKey<ItemsContextProps> = Symbol('ItemsContext')

export function useItemsContextProvider(context: ItemsContextProps) {
  provide(ItemsContextKey, context)
}

export function useItemsContext() {
  return inject(ItemsContextKey, {})
}
