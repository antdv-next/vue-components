import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { nextTick } from 'vue'

const wrappers: VueWrapper<any>[] = []

/** Mounts with real transitions, in the document. */
export function mountDropdown(component: any): VueWrapper<any> {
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

export const getPopup = (prefixCls = 'vc-dropdown') => document.querySelector<HTMLElement>(`.${prefixCls}`)!

/** Text of the popup, `undefined` if it is closed. */
export function shownText(prefixCls?: string) {
  const popup = getPopup(prefixCls)
  return popup && popup.style.display !== 'none' ? popup.textContent! : undefined
}

export function fire(target: Element | DOMWrapper<Element>, type: string, init: MouseEventInit = {}) {
  const element = target instanceof Element ? target : target.element
  element.dispatchEvent(new MouseEvent(type, { bubbles: !/enter$|leave$|^focus$|^blur$/.test(type), cancelable: true, ...init }))
}
