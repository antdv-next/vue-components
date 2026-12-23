import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { nextTick } from 'vue'

const wrappers: VueWrapper<any>[] = []

/** Mounts with real transitions, in the document. */
export function mountTour(component: any): VueWrapper<any> {
  const wrapper = mount(component, {
    attachTo: document.body,
    global: { stubs: { transition: false, teleport: false } },
  })
  wrappers.push(wrapper)
  return wrapper
}

export function cleanup() {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount())
  document.body.innerHTML = ''
}

/** Lets the timers run for `ms`, and everything that follows from them settle. */
export async function settle(ms = 50) {
  for (let i = 0; i < 4; i += 1) {
    await nextTick()
    await vi.advanceTimersByTimeAsync(i ? 0 : ms)
  }
}

export const getPopup = (prefixCls = 'vc-tour') => document.querySelector<HTMLElement>(`.${prefixCls}`)!

/** Text of the popup, `undefined` if it is closed. */
export function shownText(prefixCls?: string) {
  const popup = getPopup(prefixCls)
  return popup && popup.style.display !== 'none' ? popup.textContent! : undefined
}

export function fire(target: Element | DOMWrapper<Element>, type: string) {
  const element = target instanceof Element ? target : target.element
  element.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
}

export function pressKey(key: string, target: EventTarget = document.body) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event
}

/** An element of the page at a position. jsdom has no layout. */
export function createTarget(left: number, top: number, width: number, height: number) {
  const element = document.body.appendChild(document.createElement('button'))
  const rect = { left, top, width, height }
  element.getBoundingClientRect = () => new DOMRect(rect.left, rect.top, rect.width, rect.height)
  element.scrollIntoView = vi.fn()
  return Object.assign(element, { rect })
}

export const find = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
export const text = (selector: string) => find(selector)?.textContent
