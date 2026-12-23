import type { VueNode } from '@v-c/util/dist/type'
import type { InjectionKey } from 'vue'
import type { OptionProps } from './interface'
import { inject, provide } from 'vue'

/** The same object for as long as the component lives. What changes is a getter. */
export interface MentionsContextProps {
  readonly notFoundContent: VueNode
  readonly activeIndex: number
  setActiveIndex: (index: number) => void
  selectOption: (option: OptionProps) => void
  onFocus: (e: FocusEvent) => void
  onBlur: (e: FocusEvent) => void
  onScroll: (e: UIEvent) => void
}

const MentionsContextKey: InjectionKey<MentionsContextProps> = Symbol('MentionsContext')

export function useMentionsContext() {
  return inject(MentionsContextKey)!
}

export function useMentionsProvider(value: MentionsContextProps) {
  provide(MentionsContextKey, value)
}
