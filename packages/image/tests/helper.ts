import { expect, vi } from 'vitest'
import { nextTick } from 'vue'
import Image from '../src'

export const isVapor = !!(Image as any).__vapor

/** Without comments, which stand for what is not rendered. */
export function strip(html = '') {
  return html.replace(/<!--.*?-->/g, '')
}

/** In Vapor the static attributes come first, so there the order does not count. */
export function order(html: string) {
  return isVapor
    ? strip(html).replace(/<\w[^>]*>/g, tag => tag.split(/(?<=^<\w+|")(?= |>)/).sort().join(''))
    : strip(html)
}

export function query<T extends HTMLElement = HTMLElement>(selector: string) {
  return document.body.querySelector<T>(selector)
}

export const preview = (part = '') => query(`.vc-image-preview${part && `-${part}`}`)

export const previewImg = () => preview('img') as HTMLImageElement

export const action = (type: string) => query<HTMLButtonElement>(`.vc-image-preview-actions-action-${type}`)!

/** Transforms wait for a frame. */
export async function frame() {
  await new Promise(resolve => setTimeout(resolve, 40))
  await nextTick()
}

/** The slots of `Portal` and `Transition` take a tick each. */
export async function flush() {
  for (let i = 0; i < 4; i++)
    await nextTick()
}

/** jsdom has no `pageX` / `pageY`. */
export function mouse(target: EventTarget, type: string, x: number, y: number, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, ...init })
  Object.defineProperties(event, { pageX: { value: x }, pageY: { value: y } })
  target.dispatchEvent(event)
  return frame()
}

export function touch(target: EventTarget, type: string, ...points: [number, number][]) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'touches', { value: points.map(([clientX, clientY]) => ({ clientX, clientY })) })
  target.dispatchEvent(event)
  return frame()
}

/** Test Utils only stubs the transitions of the Virtual DOM, so it takes a while in Vapor. */
export const closed = () => vi.waitFor(() => expect(preview()).toBeNull())

export function press(key: string, target: EventTarget = window) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  return flush()
}
