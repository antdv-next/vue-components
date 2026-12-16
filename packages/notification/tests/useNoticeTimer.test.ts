import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, shallowRef } from 'vue'
import useNoticeTimer from '../src/hooks/useNoticeTimer'

describe('useNoticeTimer', () => {
  let scope: ReturnType<typeof effectScope> | null = null

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(
      cb => setTimeout(() => cb(0), 16) as any,
    )
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id =>
      clearTimeout(id as any),
    )
  })

  afterEach(() => {
    scope?.stop()
    scope = null
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  function setupTimer(durationSeconds: number) {
    const onUpdate = vi.fn()
    const onClose = vi.fn()
    scope = effectScope()
    const controls = scope.run(() =>
      useNoticeTimer(computed(() => durationSeconds), onClose, onUpdate),
    )!
    return { onUpdate, onClose, resume: controls[0], pause: controls[1] }
  }

  /** Run `count` animation frames (16ms each). */
  async function frames(count: number) {
    for (let i = 0; i < count; i += 1) {
      await vi.advanceTimersByTimeAsync(16)
    }
  }

  it('reports progress and closes once the duration has elapsed', async () => {
    const { onUpdate, onClose } = setupTimer(1)

    await frames(2)
    expect(onUpdate).toHaveBeenLastCalledWith(0.032)

    await vi.advanceTimersByTimeAsync(2000)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ignores a repeated pause so paused time is not billed to passTime', async () => {
    const { onUpdate, onClose, resume, pause } = setupTimer(1)

    await frames(1)
    pause()
    await nextTick()

    // The list hovering watcher pauses an already paused timer.
    await vi.advanceTimersByTimeAsync(1000)
    pause()

    resume()
    await nextTick()

    expect(onClose).not.toHaveBeenCalled()
    expect(onUpdate.mock.lastCall![0]).toBeLessThan(0.05)

    await vi.advanceTimersByTimeAsync(2000)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('preserves the remaining duration when paused repeatedly', async () => {
    const { onUpdate, onClose, resume, pause } = setupTimer(1)

    await vi.advanceTimersByTimeAsync(200)
    pause()
    await nextTick()
    const updateCount = onUpdate.mock.calls.length

    for (let i = 0; i < 3; i += 1) {
      await vi.advanceTimersByTimeAsync(2000)
      pause()
    }

    expect(onUpdate).toHaveBeenCalledTimes(updateCount)
    expect(onClose).not.toHaveBeenCalled()

    resume()
    await nextTick()
    expect(onUpdate.mock.lastCall![0]).toBeCloseTo(0.2, 1)

    await vi.advanceTimersByTimeAsync(700)
    expect(onClose).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(200)
    expect(onUpdate).toHaveBeenLastCalledWith(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('resets progress without resuming a paused notice on update', async () => {
    const onUpdate = vi.fn()
    const onClose = vi.fn()
    const times = shallowRef(0)
    scope = effectScope()
    const [resume, pause] = scope.run(() =>
      useNoticeTimer(computed(() => 1), onClose, onUpdate, times),
    )!

    await vi.advanceTimersByTimeAsync(800)
    pause()
    times.value = 1
    await nextTick()
    await vi.advanceTimersByTimeAsync(2000)
    expect(onUpdate).toHaveBeenLastCalledWith(0)
    expect(onClose).not.toHaveBeenCalled()

    resume()
    await nextTick()
    await vi.advanceTimersByTimeAsync(900)
    expect(onClose).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('restarts a walking timer when the notice is updated', async () => {
    const onUpdate = vi.fn()
    const onClose = vi.fn()
    const times = shallowRef(0)
    scope = effectScope()
    scope.run(() => useNoticeTimer(computed(() => 1), onClose, onUpdate, times))

    await vi.advanceTimersByTimeAsync(800)
    times.value = 1
    await nextTick()
    await vi.advanceTimersByTimeAsync(800)
    expect(onClose).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(300)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  // `times` and `duration` change in one flush, in either order.
  it.each([
    [0, true],
    [0, false],
    [false, true],
    [null, true],
    [-1, true],
  ])('keeps a notice updated to a persistent duration (%s, times first: %s)', async (next, timesFirst) => {
    const onUpdate = vi.fn()
    const onClose = vi.fn()
    const times = shallowRef(0)
    const duration = shallowRef<number | false | null>(2)
    scope = effectScope()
    scope.run(() => useNoticeTimer(computed(() => duration.value), onClose, onUpdate, times))

    await vi.advanceTimersByTimeAsync(500)
    if (timesFirst) {
      times.value = 1
      duration.value = next
    }
    else {
      duration.value = next
      times.value = 1
    }
    await nextTick()
    await vi.advanceTimersByTimeAsync(5000)
    expect(onClose).not.toHaveBeenCalled()
    expect(onUpdate).toHaveBeenLastCalledWith(0)

    // Back to a timed notice.
    times.value = 2
    duration.value = 1
    await nextTick()
    await vi.advanceTimersByTimeAsync(900)
    expect(onClose).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
