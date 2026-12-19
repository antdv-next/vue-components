import { describe, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import useRangeValueChange from '../src/PickerInput/hooks/useRangeValueChange'

/**
 * Drive the interaction state machine with a fake two-field CalendarValue so
 * the resolved actions can be asserted without mounting a Picker.
 */
function setup(options: {
  fieldCount?: number
  needConfirm?: boolean
  allowEmpty?: boolean[]
  initial?: (string | null)[]
} = {}) {
  const {
    fieldCount = 2,
    needConfirm = false,
    allowEmpty = [false, false],
    initial = [null, null],
  } = options

  const calendar = ref<(string | null)[]>([...initial])
  const committed = ref<(string | null)[]>([...initial])

  const onFinalChange = vi.fn()

  const flushSubmit = vi.fn((index: number, needTriggerChange: boolean) => {
    committed.value = [...committed.value]
    committed.value[index] = calendar.value[index]
    if (needTriggerChange) {
      onFinalChange(committed.value)
    }
    return true
  })

  const triggerCalendarChange = vi.fn((index: number, value: string) => {
    const next = [...calendar.value]
    next[index] = value
    calendar.value = next
  })

  const resetValue = vi.fn((index?: number) => {
    if (index === undefined) {
      calendar.value = [...committed.value]
      return
    }
    const next = [...calendar.value]
    next[index] = committed.value[index]
    calendar.value = next
  })

  const [currentIndex, activeIndex, forceFocus, triggeredFields, triggerChange, reset]
    = useRangeValueChange<string>(
      computed(() => fieldCount),
      computed(() => needConfirm),
      computed(() => allowEmpty),
      () => calendar.value,
      triggerCalendarChange,
      flushSubmit,
      resetValue,
    )

  return {
    calendar,
    committed,
    flushSubmit,
    onFinalChange,
    resetValue,
    currentIndex,
    activeIndex,
    forceFocus,
    triggeredFields,
    triggerChange,
    reset,
  }
}

describe('useRangeValueChange', () => {
  it('starts an interaction on the first non-close event', () => {
    const ctx = setup()
    expect(ctx.currentIndex.value).toBe(null)

    ctx.triggerChange(0, 'input', 'a')

    expect(ctx.currentIndex.value).toBe(0)
    expect(ctx.triggeredFields.value).toEqual([0])
    expect(ctx.calendar.value).toEqual(['a', null])
    // `input` only modifies — it must not submit.
    expect(ctx.flushSubmit).not.toHaveBeenCalled()
  })

  it('advances and submits both fields, then emits the final change', () => {
    const ctx = setup()

    ctx.triggerChange(0, 'panel-final', 'a')
    expect(ctx.currentIndex.value).toBe(1)
    expect(ctx.forceFocus.value).toBe(true)
    expect(ctx.onFinalChange).not.toHaveBeenCalled()

    ctx.triggerChange(1, 'panel-final', 'b')

    expect(ctx.onFinalChange).toHaveBeenCalledTimes(1)
    expect(ctx.committed.value).toEqual(['a', 'b'])
    // Round complete -> interaction reset.
    expect(ctx.currentIndex.value).toBe(null)
    expect(ctx.triggeredFields.value).toEqual([])
  })

  it('keeps `activeIndex` on the last valid field after the round ends', () => {
    const ctx = setup()

    ctx.triggerChange(0, 'panel-final', 'a')
    expect(ctx.activeIndex.value).toBe(1)

    ctx.triggerChange(1, 'panel-final', 'b')
    // `currentIndex` is cleared but the panel still needs a field to render.
    expect(ctx.currentIndex.value).toBe(null)
    expect(ctx.activeIndex.value).toBe(1)
  })

  it('discards every temporary value on Escape', () => {
    const ctx = setup({ initial: ['x', 'y'] })

    ctx.triggerChange(0, 'input', 'a')
    expect(ctx.calendar.value).toEqual(['a', 'y'])

    ctx.triggerChange(0, 'esc')

    expect(ctx.resetValue).toHaveBeenCalledWith()
    expect(ctx.calendar.value).toEqual(['x', 'y'])
    expect(ctx.currentIndex.value).toBe(null)
  })

  it('finishes an untouched interaction without resetting values', () => {
    const ctx = setup({ initial: ['x', 'y'] })

    // Focus only — nothing modified.
    ctx.triggerChange(0, 'field-switch')
    ctx.triggerChange(0, 'popupClose')

    expect(ctx.resetValue).not.toHaveBeenCalled()
    expect(ctx.calendar.value).toEqual(['x', 'y'])
    expect(ctx.currentIndex.value).toBe(null)
  })

  it('part-submits without advancing on a weak keyboard submit', () => {
    const ctx = setup()

    ctx.triggerChange(0, 'input', 'a')
    ctx.triggerChange(0, 'keyboard-submit-weak')

    expect(ctx.flushSubmit).toHaveBeenCalledWith(0, false)
    // Stays on the same field.
    expect(ctx.currentIndex.value).toBe(0)
    expect(ctx.onFinalChange).not.toHaveBeenCalled()
  })

  it('ignores a field switch that is not the next field in order', () => {
    const ctx = setup({ fieldCount: 3 })

    ctx.triggerChange(0, 'input', 'a')
    ctx.triggerChange(2, 'field-switch')

    expect(ctx.currentIndex.value).toBe(0)
  })

  describe('needConfirm', () => {
    it('does not submit an unconfirmed range when the popup closes', () => {
      // Regression guard for ant-design#58803: closing the popup with only one
      // field confirmed must discard the temporary value rather than commit a
      // half-finished range.
      const ctx = setup({ needConfirm: true, initial: ['x', 'y'] })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(0, 'popupClose')

      expect(ctx.onFinalChange).not.toHaveBeenCalled()
      expect(ctx.committed.value).toEqual(['x', 'y'])
      expect(ctx.calendar.value).toEqual(['x', 'y'])
    })

    it('locks an unconfirmed non-empty field against switching away', () => {
      const ctx = setup({ needConfirm: true })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(1, 'field-switch')

      // Still on field 0 — the value was never confirmed.
      expect(ctx.currentIndex.value).toBe(0)
    })

    it('allows switching after an explicit confirm', () => {
      const ctx = setup({ needConfirm: true })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(0, 'keyboard-submit-weak')
      ctx.triggerChange(1, 'field-switch')

      expect(ctx.currentIndex.value).toBe(1)
    })

    it('resets an unconfirmed allow-empty field instead of locking', () => {
      const ctx = setup({ needConfirm: true, allowEmpty: [true, true], initial: ['x', 'y'] })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(1, 'field-switch')

      expect(ctx.currentIndex.value).toBe(1)
      // The unconfirmed edit is discarded on the way out.
      expect(ctx.calendar.value).toEqual(['x', 'y'])
    })
  })

  it('submits a valid field on popup close when confirmation is not required', () => {
    const ctx = setup()

    ctx.triggerChange(0, 'input', 'a')
    ctx.triggerChange(0, 'popupClose')

    expect(ctx.flushSubmit).toHaveBeenCalled()
    expect(ctx.committed.value[0]).toBe('a')
  })

  describe('early finish after typing one field', () => {
    it.each([[0, 'a'], [1, 'b']])('commits the typed field when the other field has a value: %s', (index, value) => {
      const ctx = setup({ initial: ['x', 'y'] })

      ctx.triggerChange(index, 'input', value)
      ctx.triggerChange(index, 'popupClose')

      expect(ctx.flushSubmit).toHaveBeenCalledWith(index, true)
      expect(ctx.onFinalChange).toHaveBeenCalledTimes(1)
      expect(ctx.onFinalChange).toHaveBeenCalledWith(index === 0 ? [value, 'y'] : ['x', value])
      expect(ctx.currentIndex.value).toBe(null)
      expect(ctx.triggeredFields.value).toEqual([])
    })

    it('commits when the other field allows empty', () => {
      const ctx = setup({ allowEmpty: [false, true], initial: ['x', null] })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(0, 'popupClose')

      expect(ctx.flushSubmit).toHaveBeenCalledWith(0, true)
      expect(ctx.onFinalChange).toHaveBeenCalledWith(['a', null])
    })

    it('does not finish early when the other field is empty and required', () => {
      const ctx = setup({ initial: [null, null] })

      ctx.triggerChange(0, 'input', 'a')
      ctx.triggerChange(0, 'popupClose')

      expect(ctx.flushSubmit).toHaveBeenCalledWith(0, false)
      expect(ctx.onFinalChange).not.toHaveBeenCalled()
    })

    it('does not finish early when confirmation is required', () => {
      const ctx = setup({ needConfirm: true, initial: ['x', 'y'] })

      ctx.triggerChange(1, 'input', 'b')
      ctx.triggerChange(1, 'popupClose')

      expect(ctx.flushSubmit).not.toHaveBeenCalled()
      expect(ctx.onFinalChange).not.toHaveBeenCalled()
      expect(ctx.calendar.value).toEqual(['x', 'y'])
    })

    it('resets the temporary value when the early finish is rejected', () => {
      const ctx = setup({ initial: ['x', 'y'] })
      ctx.flushSubmit.mockImplementation(() => false)

      ctx.triggerChange(1, 'input', 'b')
      ctx.triggerChange(1, 'popupClose')

      expect(ctx.flushSubmit).toHaveBeenCalledWith(1, true)
      expect(ctx.onFinalChange).not.toHaveBeenCalled()
      expect(ctx.resetValue).toHaveBeenCalledWith()
      expect(ctx.calendar.value).toEqual(['x', 'y'])
      expect(ctx.currentIndex.value).toBe(null)
    })

    it('keeps the normal flow after Enter and only commits once the other field is left', () => {
      const ctx = setup({ initial: ['x', 'y'] })

      ctx.triggerChange(1, 'input', 'b')
      ctx.triggerChange(1, 'keyboard-submit')
      expect(ctx.onFinalChange).not.toHaveBeenCalled()
      expect(ctx.currentIndex.value).toBe(0)
      expect(ctx.forceFocus.value).toBe(true)

      ctx.triggerChange(0, 'popupClose')
      expect(ctx.onFinalChange).toHaveBeenCalledTimes(1)
      expect(ctx.onFinalChange).toHaveBeenCalledWith(['x', 'b'])
    })
  })

  it('discards an empty field on popup close when empty is not allowed', () => {
    const ctx = setup({ initial: ['x', 'y'] })

    ctx.triggerChange(0, 'input', null as any)
    ctx.triggerChange(0, 'popupClose')

    expect(ctx.onFinalChange).not.toHaveBeenCalled()
    expect(ctx.calendar.value).toEqual(['x', 'y'])
  })

  describe('switch fields without editing', () => {
    it.each([true, false])('restarts from the entered field instead of locking, needConfirm: %s', (needConfirm) => {
      for (const [first, second] of [[0, 1], [1, 0]]) {
        const ctx = setup({ needConfirm, initial: needConfirm ? ['x', 'y'] : undefined })

        ctx.triggerChange(first, 'field-switch')
        ctx.triggerChange(second, 'field-switch')

        expect(ctx.currentIndex.value).toBe(second)
        // Not `first`, or submitting `second` would emit the final change
        expect(ctx.triggeredFields.value).toEqual([second])
        expect(ctx.resetValue).not.toHaveBeenCalled()
        expect(ctx.flushSubmit).not.toHaveBeenCalled()
      }
    })

    it('does not count the fields passed through after a restart', () => {
      const ctx = setup({ allowEmpty: [false, true] })

      ctx.triggerChange(0, 'field-switch')
      ctx.triggerChange(1, 'field-switch')
      ctx.triggerChange(0, 'field-switch')
      expect(ctx.triggeredFields.value).toEqual([0])

      ctx.triggerChange(0, 'panel-final', 'a')
      expect(ctx.currentIndex.value).toBe(1)
      expect(ctx.onFinalChange).not.toHaveBeenCalled()

      // Edited, so switching follows the normal rules again
      ctx.triggerChange(0, 'field-switch')
      expect(ctx.onFinalChange).toHaveBeenCalledWith(['a', null])
    })

    it('keeps the confirmed field of a restarted interaction', () => {
      const ctx = setup({ needConfirm: true, initial: ['x', 'y'] })

      ctx.triggerChange(0, 'field-switch')
      ctx.triggerChange(1, 'field-switch')
      // Tab confirms the field it leaves
      ctx.triggerChange(1, 'keyboard-submit-weak')
      ctx.triggerChange(0, 'field-switch')
      expect(ctx.triggeredFields.value).toEqual([1, 0])

      ctx.triggerChange(0, 'panel-final', 'a')
      ctx.triggerChange(0, 'confirm')
      expect(ctx.onFinalChange).toHaveBeenCalledTimes(1)
      expect(ctx.onFinalChange).toHaveBeenCalledWith(['a', 'y'])
    })

    it.each([
      ['a value that needs no confirm', { initial: ['x', 'y'] }],
      ['allowEmpty', { allowEmpty: [true, true] }],
    ])('counts the field left with %s', (_, options) => {
      const ctx = setup(options)

      ctx.triggerChange(0, 'field-switch')
      ctx.triggerChange(1, 'field-switch')

      expect(ctx.currentIndex.value).toBe(1)
      expect(ctx.triggeredFields.value).toEqual([0, 1])
    })

    it.each([true, false])('keeps the lock of an edited field, needConfirm: %s', (needConfirm) => {
      const ctx = setup({ needConfirm })

      ctx.triggerChange(0, 'field-switch')
      // Incomplete text has no value
      ctx.triggerChange(0, 'input')
      ctx.triggerChange(1, 'field-switch')

      expect(ctx.currentIndex.value).toBe(0)
    })

    it('continues the interaction when the same field is focused again', () => {
      const ctx = setup({ needConfirm: true, initial: ['x', 'y'] })

      ctx.triggerChange(0, 'field-switch')
      ctx.triggerChange(0, 'keyboard-submit-weak')
      ctx.triggerChange(1, 'field-switch')
      // e.g. back from another window
      ctx.triggerChange(1, 'field-switch')

      expect(ctx.currentIndex.value).toBe(1)
      expect(ctx.triggeredFields.value).toEqual([0, 1])
    })
  })

  it('reset() clears bookkeeping without touching values', () => {
    const ctx = setup({ initial: ['x', 'y'] })

    ctx.triggerChange(0, 'input', 'a')
    ctx.reset()

    expect(ctx.currentIndex.value).toBe(null)
    expect(ctx.triggeredFields.value).toEqual([])
    expect(ctx.resetValue).not.toHaveBeenCalled()
    expect(ctx.calendar.value).toEqual(['a', 'y'])
  })
})
