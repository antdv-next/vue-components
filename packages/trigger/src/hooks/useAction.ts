import type { Ref } from 'vue'
import { computed, toRef } from 'vue'

type InternalActionType = 'hover' | 'focus' | 'click' | 'contextmenu' | 'touch'

type ExternalActionType = InternalActionType | Uppercase<InternalActionType> | 'contextMenu'

type ActionTypes = ExternalActionType | ExternalActionType[]

function toArray<T>(val?: T | T[]) {
  return val ? (Array.isArray(val) ? val : [val]) : []
}

function normalizeAction(action: ExternalActionType): InternalActionType {
  if (typeof action === 'string') {
    return action.toLowerCase() as InternalActionType
  }
  return action
}
export default function useAction(
  action: Ref<ActionTypes>,
  showAction?: Ref<ActionTypes | undefined>,
  hideAction?: Ref<ActionTypes | undefined>,
) {
  const actions = computed(() => {
    const mergedShowAction = toArray(showAction?.value ?? action.value).map(normalizeAction)
    const mergedHideAction = toArray(hideAction?.value ?? action.value).map(normalizeAction)

    const showActionSet = new Set(mergedShowAction)
    const hideActionSet = new Set(mergedHideAction)

    if (showActionSet.has('hover') && !showActionSet.has('click')) {
      showActionSet.add('touch')
    }

    if (hideActionSet.has('hover') && !hideActionSet.has('click')) {
      hideActionSet.add('touch')
    }
    return [showActionSet, hideActionSet] as const
  })
  return [toRef(() => actions.value[0]), toRef(() => actions.value[1])] as const
}
