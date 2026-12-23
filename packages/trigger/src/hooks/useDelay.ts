import { onBeforeUnmount } from 'vue'

export default function useDelay() {
  let delayTimer: ReturnType<typeof setTimeout> | null = null
  const clearDelay = () => {
    if (delayTimer) {
      clearTimeout(delayTimer)
      delayTimer = null
    }
  }

  const delayInvoke = (callback: VoidFunction, delay: number) => {
    clearDelay()

    if (delay === 0) {
      callback()
    }
    else {
      delayTimer = setTimeout(() => {
        callback()
      }, delay * 1000)
    }
  }

  onBeforeUnmount(() => {
    clearDelay()
  })
  return delayInvoke
}
