import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { nextTick } from 'vue'

const wrappers: VueWrapper<any>[] = []

/** Mounts with real transitions, in the document. */
export function mountTrigger(component: any, options: Record<string, any> = {}): VueWrapper<any> {
  const wrapper = mount(component, {
    attachTo: document.body,
    ...options,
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

export const getPopups = (prefixCls = 'vc-trigger-popup') => [...document.querySelectorAll<HTMLElement>(`.${prefixCls}`)]
export const isShown = (popup?: HTMLElement | null) => !!popup && popup.style.display !== 'none'
/** Text of the popups that are open. */
export const shownText = () => getPopups().filter(isShown).map(popup => popup.textContent)

export function fire(target: Element | DOMWrapper<Element>, type: string, init: Record<string, any> = {}) {
  const element = target instanceof Element ? target : target.element
  const { clientX, clientY, relatedTarget, ...rest } = init
  const bubbles = !/enter$|leave$|^focus$|^blur$/.test(type)
  const event = new MouseEvent(type, { bubbles, cancelable: true, composed: true, clientX, clientY, relatedTarget, ...rest })
  element.dispatchEvent(event)
  return event
}
