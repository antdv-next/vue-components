import type { Ref } from 'vue'
import createNode from '@v-c/util/dist/createNode'
import OptionListHolder from './OptionListHolder.vue'

/** `useOptionList` for Vapor, where only a component can be a default node. */
export default function useOptionList(getOptionList: () => any, listRef: Ref<any>): () => any {
  return () => createNode(OptionListHolder, () => ({ optionList: getOptionList(), listRef }))
}
