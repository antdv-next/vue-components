import { describe, expect, it } from 'vitest'
import { getSeparatedContent } from '../src/utils/valueUtil'

// react-component/select#1281
describe('getSeparatedContent', () => {
  it('applies overlapping separators in caller order before limiting the result', () => {
    expect(getSeparatedContent('0abc1', ['ab', 'bc'])).toEqual(['0', 'c1'])
    expect(getSeparatedContent('0abc1', ['bc', 'ab'])).toEqual(['0a', '1'])
    expect(getSeparatedContent(',,a;;b,c', [',', ';'], 2)).toEqual(['a', 'b'])
    expect(getSeparatedContent(',,,', [','])).toEqual([])
    expect(getSeparatedContent('a,b', [','], 0)).toEqual([])
    expect(getSeparatedContent('abc', [','])).toBeNull()
  })

  it('stops at an empty separator and preserves earlier splits', () => {
    expect(getSeparatedContent('a,b;c', [',', '', ';'])).toEqual(['a', 'b;c'])
  })

  it('splits a large pasted list without copying the accumulated tokens', () => {
    const values = Array.from({ length: 2000 }, (_, i) => String(i))
    const text = values.join(',;')

    // Spreading the accumulated tokens reads every earlier token again for each piece
    const iterator = Array.prototype[Symbol.iterator]
    let reads = 0
    // eslint-disable-next-line no-extend-native
    Array.prototype[Symbol.iterator] = function (this: unknown[]) {
      reads += this.length
      return iterator.call(this)
    } as typeof iterator
    let result: string[] | null
    try {
      result = getSeparatedContent(text, [',', ';'])
    }
    finally {
      // eslint-disable-next-line no-extend-native
      Array.prototype[Symbol.iterator] = iterator
    }

    expect(result).toEqual(values)
    expect(reads).toBeLessThanOrEqual(10 * values.length)
  })
})
