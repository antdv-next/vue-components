import type { Ref, WatchSource } from 'vue'
import { computed, onScopeDispose, shallowRef, watch } from 'vue'

/**
 * Runs the notice auto-close timer and reports progress updates via rAF.
 * Returns controls to pause and resume the timer. Mirrors rc-notification@2.0
 * useNoticeTimer.
 */
export default function useNoticeTimer(
  duration: Readonly<Ref<number | false | null | undefined>>,
  onClose: () => void,
  onUpdate: (percent: number) => void,
  times?: WatchSource<number | undefined>,
): [() => void, () => void] {
  // Derived instead of synced by a watcher: an update can change `duration` and
  // `times` in the same flush, and the loop must never read a stale duration.
  const durationMs = computed(() => {
    const next = typeof duration.value === 'number' ? duration.value : 0
    return Math.max(next, 0) * 1000
  })
  const walking = shallowRef(false)
  // A pause and a resume in one tick leave `walking` as it was, which Vue 3.6 does not report.
  const resumed = shallowRef(0)
  let passTime = 0
  let lastRafTime: number | null = null
  let rafId: number | null = null

  const syncPassTime = () => {
    const now = Date.now()
    if (lastRafTime !== null) {
      passTime += now - lastRafTime
    }
    lastRafTime = now
  }

  const cancelStep = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  // Repeat pause calls are ignored: re-syncing would bill the paused span into passTime.
  const onPause = () => {
    if (!walking.value) {
      return
    }
    syncPassTime()
    lastRafTime = null
    // Stop counting time right away instead of waiting for the walking watcher.
    cancelStep()
    walking.value = false
  }

  const onResume = () => {
    if (durationMs.value > 0) {
      lastRafTime = Date.now()
      if (!walking.value) {
        resumed.value += 1
      }
      walking.value = true
    }
    else {
      onUpdate(0)
    }
  }

  const timesSource: WatchSource<number | undefined> = times ?? (() => undefined)

  // Reset progress when the duration changes or the notice is updated with the
  // same key (`times` bumps), without resuming a paused notice.
  watch([durationMs, timesSource], ([ms], [prevMs]) => {
    passTime = 0
    lastRafTime = null
    onUpdate(0)
    if (ms !== prevMs) {
      walking.value = ms > 0
    }
  }, { immediate: true })

  // Drive the rAF loop while walking is true; restart it after a reset.
  watch([walking, timesSource, resumed], ([isWalking]) => {
    cancelStep()
    // `walking` may still be true here when the same update removed the duration.
    if (!isWalking || !(durationMs.value > 0)) {
      return
    }
    lastRafTime = Date.now()

    const step = () => {
      syncPassTime()
      if (passTime >= durationMs.value) {
        onUpdate(1)
        onClose()
        return
      }
      onUpdate(Math.min(passTime / durationMs.value, 1))
      rafId = requestAnimationFrame(step)
    }

    step()
  }, { immediate: true })

  onScopeDispose(() => {
    cancelStep()
  })

  return [onResume, onPause]
}
