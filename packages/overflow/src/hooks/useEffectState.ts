import type { Ref } from 'vue'
import useEvent from '@v-c/util/dist/hooks/useEvent'
import { shallowRef } from 'vue'
import channelUpdate from './channelUpdate'

type Updater<T> = T | ((origin: T) => T)

type UpdateCallbackFunc = () => void

type NotifyEffectUpdate = (callback: UpdateCallbackFunc) => void

/**
 * Batcher for record any useEffectState need update.
 */
export function useBatcher(): NotifyEffectUpdate {
  // Updater Trigger
  let updateFuncList: UpdateCallbackFunc[] | null = null

  // Notify update
  const notifyEffectUpdate: NotifyEffectUpdate = (callback) => {
    if (!updateFuncList) {
      updateFuncList = []

      channelUpdate(() => {
        updateFuncList!.forEach((fn) => {
          fn()
        })
        updateFuncList = null
      })
    }

    updateFuncList.push(callback)
  }

  return notifyEffectUpdate
}

/**
 * Trigger state update by ref to save perf.
 */
export default function useEffectState<T>(
  notifyEffectUpdate: NotifyEffectUpdate,
  defaultValue?: T | null | undefined,
): [Ref<T | null | undefined>, (nextValue: Updater<T>) => void] {
  // Value
  const stateValue = shallowRef(defaultValue) as Ref<T | null | undefined>

  // Set State
  const setEffectVal = useEvent((nextValue: Updater<T>) => {
    notifyEffectUpdate(() => {
      if (typeof nextValue === 'function') {
        const updater = nextValue as (origin: T | null | undefined) => T
        stateValue.value = updater(stateValue.value as T)
      }
      else {
        stateValue.value = nextValue as any
      }
    })
  })

  return [stateValue, setEffectVal]
}
