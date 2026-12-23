import type { Ref } from 'vue'
import type { DisplayValueType } from '../../interface'
import type { InputRef } from '../interface'
import { h } from 'vue'
import Input from '../Input.vue'
import SelectorItem from './SelectorItem.vue'

export interface SelectorNodes {
  renderItem: (item: DisplayValueType, info: { index: number }) => any
  renderRest: (omittedValues: DisplayValueType[]) => any
  renderInput: () => any
}

/**
 * The content of the Overflow in the Virtual DOM. The functions stay the same, so a tag only
 * updates when it gets another value, which slots would not allow for. There is none in
 * Vapor, where slots do so by themselves, see `useSelectorNodes.vapor.ts`.
 */
export default function useSelectorNodes(
  inputRef: Ref<InputRef | undefined>,
  getInputProps: () => Record<string, any>,
): SelectorNodes | undefined {
  return {
    renderItem: (item, { index }) => h(SelectorItem, { item, index }),
    renderRest: omittedValues => h(SelectorItem, { omittedValues }),
    renderInput: () => h(Input, { ref: inputRef, ...getInputProps() }),
  }
}
