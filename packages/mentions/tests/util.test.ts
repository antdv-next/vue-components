import { describe, expect, it, vi } from 'vitest'
import { filterOption, getBeforeSelectionText, getLastMeasureIndex, replaceWithMeasure, setInputSelection, validateSearch } from '../src/util'

function createField(value: string, start: number) {
  const field = document.body.appendChild(document.createElement('textarea'))
  field.value = value
  field.setSelectionRange(start, start)
  return field
}

describe('mentions util', () => {
  it('finds the last prefix', () => {
    expect(getLastMeasureIndex('@a #b', ['@', '#'])).toEqual({ location: 3, prefix: '#' })
    expect(getLastMeasureIndex('@a #b @', ['@', '#'])).toEqual({ location: 6, prefix: '@' })
    expect(getLastMeasureIndex('a', ['@'])).toEqual({ location: -1, prefix: '' })
  })

  it.each([
    // text, location of the prefix, caret, option, split, result, next caret
    ['hi @li', 3, 6, 'light', ' ', 'hi @light ', 10],
    ['hi@li', 2, 5, 'light', ' ', 'hi @light ', 10],
    ['@litest', 0, 3, 'light', ' ', '@light test', 7],
    ['@li, @b', 0, 3, 'light', ', ', '@light, @b', 8],
    ['a@li', 1, 4, 'light', '', 'a@light', 7],
    ['@LIGHT', 0, 3, 'light', ' ', '@light ', 7],
  ])('puts the option into "%s"', (text, measureLocation, selectionStart, targetText, split, result, selectionLocation) => {
    expect(replaceWithMeasure(text, { measureLocation, prefix: '@', targetText, selectionStart, split })).toEqual({ text: result, selectionLocation })
  })

  it('reads and sets the selection', () => {
    const field = createField('one two', 3)
    expect(getBeforeSelectionText(field)).toBe('one')
    const onFocus = vi.fn()
    field.addEventListener('focus', onFocus)
    setInputSelection(field, 5)
    expect([field.selectionStart, field.selectionEnd]).toEqual([5, 5])
    expect(document.activeElement).toBe(field)
    expect(onFocus).toHaveBeenCalledTimes(1)
    field.remove()
  })

  it('validates and filters', () => {
    expect(validateSearch('a b', ' ')).toBe(false)
    expect(validateSearch('ab', ' ')).toBe(true)
    expect(validateSearch('a b', '')).toBe(true)
    expect(filterOption('IG', { value: 'Light' })).toBe(true)
    expect(filterOption('x', { value: 'Light' })).toBe(false)
    expect(filterOption('x', {})).toBe(false)
    expect(filterOption('', {})).toBe(true)
  })
})
