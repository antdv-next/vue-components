import type { DataDrivenOptionProps, MentionsProps, OptionProps } from './interface'
import isEqual from '@v-c/util/dist/isEqual'

/**
 * Cut input selection into 2 part and return text before selection start
 */
export function getBeforeSelectionText(input: HTMLTextAreaElement) {
  const { selectionStart } = input
  return input.value.slice(0, selectionStart)
}

interface MeasureIndex {
  location: number
  prefix: string
}
/**
 * Find the last match prefix index
 */
export function getLastMeasureIndex(
  text: string,
  prefix: string[],
): MeasureIndex {
  return prefix.reduce(
    (lastMatch: MeasureIndex, prefixStr): MeasureIndex => {
      const lastIndex = text.lastIndexOf(prefixStr)
      if (lastIndex > lastMatch.location) {
        return {
          location: lastIndex,
          prefix: prefixStr,
        }
      }
      return lastMatch
    },
    { location: -1, prefix: '' },
  )
}

interface MeasureConfig {
  measureLocation: number
  prefix: string
  targetText: string
  selectionStart: number
  split: string
}

function lower(char: string | undefined): string {
  return (char || '').toLowerCase()
}

function reduceText(text: string, targetText: string, split: string) {
  const firstChar = text[0]
  if (!firstChar || firstChar === split) {
    return text
  }

  // Reuse rest text as it can
  let restText = text
  const targetTextLen = targetText.length
  for (let i = 0; i < targetTextLen; i += 1) {
    if (lower(restText[i]) !== lower(targetText[i])) {
      restText = restText.slice(i)
      break
    }
    else if (i === targetTextLen - 1) {
      restText = restText.slice(targetTextLen)
    }
  }

  return restText
}

/**
 * Paint targetText into current text:
 *  text: little@litest
 *  targetText: light
 *  => little @light test
 */
export function replaceWithMeasure(text: string, measureConfig: MeasureConfig) {
  const { measureLocation, prefix, targetText, selectionStart, split }
    = measureConfig

  // Before text will append one space if have other text
  let beforeMeasureText = text.slice(0, measureLocation)
  if (beforeMeasureText[beforeMeasureText.length - split.length] === split) {
    beforeMeasureText = beforeMeasureText.slice(
      0,
      beforeMeasureText.length - split.length,
    )
  }
  if (beforeMeasureText) {
    beforeMeasureText = `${beforeMeasureText}${split}`
  }

  // Cut duplicate string with current targetText
  let restText = reduceText(
    text.slice(selectionStart),
    targetText.slice(selectionStart - measureLocation - prefix.length),
    split,
  )
  if (restText.slice(0, split.length) === split) {
    restText = restText.slice(split.length)
  }

  const connectedStartText = `${beforeMeasureText}${prefix}${targetText}${split}`

  return {
    text: `${connectedStartText}${restText}`,
    selectionLocation: connectedStartText.length,
  }
}

export function setInputSelection(
  input: HTMLTextAreaElement,
  location: number,
) {
  input.setSelectionRange(location, location)

  /**
   * Reset caret into view.
   * Since this function always called by user control, it's safe to focus element.
   */
  input.blur()
  input.focus()
}

// Plain signatures on purpose: an overloaded function type (the previous
// zero-arg self-returning overload) breaks contextual parameter inference
// for user callbacks typed as `typeof filterOption` downstream.
export function validateSearch(text: string, split: MentionsProps['split']): boolean {
  return !split || !(text ?? '').includes(split)
}

export function filterOption(input: string, option: OptionProps): boolean {
  const inputText = typeof input === 'string' ? input : String(input ?? '')
  const lowerCase = inputText.toLowerCase()
  const value = option?.value ?? ''
  return value.toLowerCase().includes(lowerCase)
}

/**
 * Options are copied for each search. This puts back the copies of `prev` that are still equal:
 * for another object, Vapor would mount the label again if a function returns it.
 */
export function keepEqualOptions(next: DataDrivenOptionProps[], prev: DataDrivenOptionProps[] = []) {
  const kept = new Map(prev.map(option => [option.key, option]))
  return next.map((option) => {
    const old = kept.get(option.key)
    return old && isEqual(old, option, true) ? old : option
  })
}
