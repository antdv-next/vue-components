import { nextTick } from 'vue'

const prefixCls = '.vc-mentions'

// Not in jsdom, but called once the popup is open
HTMLElement.prototype.scrollIntoView ??= () => {}

export const KEYS = {
  Shift: 16,
  Enter: 13,
  Escape: 27,
  ArrowUp: 38,
  ArrowDown: 40,
} as Record<string, number>

export async function flush() {
  for (let i = 0; i < 4; i++)
    await nextTick()
}

/** Blur is told in a timeout, and the popup opens in a few frames. */
export async function settle(ms = 30) {
  await flush()
  await new Promise(resolve => setTimeout(resolve, ms))
  await flush()
}

export const getField = () => document.querySelector('textarea')!
export const getMeasure = () => document.querySelector<HTMLElement>(`${prefixCls}-measure`)
/** The element of the prefix, and the text before it. The popup is placed below the one, which depends on the other. */
export function getMark() {
  const mark = getMeasure()!.querySelector('span')!
  const range = document.createRange()
  range.setStart(getMeasure()!, 0)
  range.setEndBefore(mark)
  return [range.toString(), mark.textContent]
}
export const getPopup = () => document.querySelector<HTMLElement>(`${prefixCls}-dropdown`)
export const getList = () => document.querySelector<HTMLElement>(`${prefixCls}-dropdown-menu`)!
export const getItems = () => [...document.querySelectorAll<HTMLElement>(`${prefixCls}-dropdown-menu-item`)]
export const getTexts = () => getItems().map(item => item.textContent)
export const getActive = () => getItems().filter(item => item.classList.contains('vc-mentions-dropdown-menu-item-active')).map(item => item.textContent)

export function fireKey(type: 'keydown' | 'keyup', key: string, target: EventTarget = getField()) {
  const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true })
  Object.defineProperty(event, 'which', { value: KEYS[key] ?? key.toUpperCase().charCodeAt(0) })
  target.dispatchEvent(event)
  return event
}

/** Press and release a key that does not type. Returns the `keydown`. */
export async function press(key: string) {
  const event = fireKey('keydown', key)
  await flush()
  fireKey('keyup', key)
  await flush()
  return event
}

/** Leaves `text` in the field as the last key did. `|` is where the caret is, or else at the end. */
export async function type(text: string, key?: string) {
  const field = getField()
  const caret = text.includes('|') ? text.indexOf('|') : text.length
  const value = text.replace('|', '')
  const lastKey = key ?? value[caret - 1] ?? ''
  fireKey('keydown', lastKey)
  if (field.value !== value) {
    field.value = value
    field.setSelectionRange(caret, caret)
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
  field.setSelectionRange(caret, caret)
  await flush()
  // A controlled value may have been put back, which moves the caret
  field.setSelectionRange(caret, caret)
  fireKey('keyup', lastKey)
  await flush()
}
