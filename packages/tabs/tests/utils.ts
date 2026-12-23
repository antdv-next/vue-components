import { _rs } from '@v-c/resize-observer/dist/utils/observerUtil'
import { mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { h, nextTick, shallowReactive } from 'vue'
import Tabs from '../src'

export const TAB_SIZE = 100
export const ADD_SIZE = 20
export const OPERATION_SIZE = 40

/** jsdom has no layout. Tabs are as large in both directions, one after the other. */
export function mockLayout(containerSize: number) {
  const layout = { containerSize }

  function getRect(el: HTMLElement) {
    const is = (name: string) => el.classList.contains(`vc-tabs-${name}`)
    let size = 0
    let start = 0
    if (el.dataset.nodeKey !== undefined) {
      size = TAB_SIZE
      start = Array.from(el.parentElement!.children).indexOf(el) * TAB_SIZE
    }
    else if (is('nav')) {
      size = layout.containerSize
    }
    else if (is('nav-list')) {
      size = el.querySelectorAll('[data-node-key]').length * TAB_SIZE + (el.querySelector('.vc-tabs-nav-add') ? ADD_SIZE : 0)
    }
    else if (is('nav-add')) {
      size = ADD_SIZE
    }
    else if (is('nav-operations')) {
      size = OPERATION_SIZE
    }
    return { x: start, y: start, left: start, top: start, right: start + size, bottom: start + size, width: size, height: size } as DOMRect
  }

  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return getRect(this).width
  })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return getRect(this).height
  })
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return getRect(this).left
  })
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
    return getRect(this).top
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return getRect(this)
  })
  return layout
}

export async function flush() {
  for (let i = 0; i < 8; i++)
    await nextTick()
}

/** With fake timers. */
export async function settle(ms = 50) {
  await flush()
  vi.advanceTimersByTime(ms)
  await flush()
}

/** What the observer reports first, and after each change of `mockLayout`. */
export async function resize() {
  const targets = document.querySelectorAll('.vc-tabs-nav, .vc-tabs-nav-wrap, .vc-tabs-nav-list')
  _rs!(Array.from(targets, target => ({ target })) as any)
  await settle()
}

export function find(selector: string) {
  return document.querySelector<HTMLElement>(selector)!
}

export function findAll(selector: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(selector))
}

export function texts(selector: string) {
  return findAll(selector).map(el => el.textContent!.trim())
}

/** The button of a tab. */
export function tab(key: string) {
  return find(`[data-node-key="${key}"] [role="tab"]`)
}

export function activeKey() {
  return find('[role="tab"][aria-selected="true"]')?.parentElement!.dataset.nodeKey
}

export function transform() {
  return find('.vc-tabs-nav-list').style.transform
}

export function fire(el: Element, type: string, init: Record<string, any> = {}) {
  const event = new Event(type, { bubbles: !['mouseenter', 'mouseleave'].includes(type), cancelable: true })
  for (const key in init)
    Object.defineProperty(event, key, { value: init[key] })
  el.dispatchEvent(event)
  return event
}

export async function press(el: Element, code: string) {
  const event = fire(el, 'keydown', { code })
  await settle()
  return event
}

export function getItems(count: number, extra: Record<string, any> = {}) {
  return Array.from({ length: count }, (_, i) => ({ key: `${i + 1}`, label: `Tab ${i + 1}`, children: `Content ${i + 1}`, ...extra }))
}

/** Assign to `state` to change the props. */
export async function mountTabs(props: Record<string, any>) {
  const state = shallowReactive<Record<string, any>>({ ...props })
  const wrapper = mount(() => h(Tabs, { ...state } as any), {
    attachTo: document.body,
    global: { stubs: { transition: false, teleport: false } },
  })
  await settle()
  await resize()
  return { state, wrapper }
}
