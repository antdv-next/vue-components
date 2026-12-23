import { nextTick } from 'vue'
import Cascader from '../src'

export const SPLIT = '__VC_CASCADER_SPLIT__'

/** Whether the tests run in the Vapor project */
export const isVapor = !!(Cascader as any).__vapor

export async function flush() {
  await nextTick()
  // Vue ignores an event in the millisecond in which its listener was added
  await new Promise(resolve => setTimeout(resolve, 2))
  await nextTick()
}

export function query<T extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<T>(selector)!
}

export function queryAll(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)]
}

export const texts = (selector: string) => queryAll(selector).map(node => node.textContent)

export const getCell = (...path: (string | number)[]) => query(`[data-path-key="${path.join(SPLIT)}"]`)

/** The labels of each column */
export function getColumns() {
  return queryAll('.vc-cascader-menu')
    .map(menu => [...menu.querySelectorAll('.vc-cascader-menu-item-content')].map(node => node.textContent))
}

export function getActivePaths() {
  return queryAll('.vc-cascader-menu-item-active')
    .map(item => item.dataset.pathKey!.split(SPLIT).join('/'))
}

export async function click(element: Element) {
  element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  await flush()
}

export async function hover(element: Element) {
  element.dispatchEvent(new MouseEvent('mouseenter'))
  await flush()
}

const KEYS = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Backspace: 8, Enter: 13, Escape: 27 }

export async function press(...keys: (keyof typeof KEYS)[]) {
  for (const key of keys) {
    for (const type of ['keydown', 'keyup']) {
      query('input').dispatchEvent(new KeyboardEvent(type, {
        key,
        keyCode: KEYS[key],
        which: KEYS[key],
        bubbles: true,
        cancelable: true,
      } as KeyboardEventInit))
    }
    await flush()
  }
}

export async function type(value: string) {
  query<HTMLInputElement>('input').value = value
  query('input').dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

export function getAddress(): any[] {
  return [
    { label: 'Fujian', value: 'fj', children: [
      { label: 'Xiamen', value: 'xiamen' },
      { label: 'Fuzhou', value: 'fuzhou', disabled: true, children: [{ label: 'Mawei', value: 'mawei' }] },
    ] },
    { label: 'Zhejiang', value: 'zj', children: [
      { label: 'Hangzhou', value: 'hangzhou', children: [{ label: 'Yuhang', value: 'yuhang' }, { label: 'Xihu', value: 'xihu' }] },
      { label: 'Ningbo', value: 'ningbo' },
    ] },
    { label: 'Beijing', value: 'bj', children: [{ label: 'Chaoyang', value: 'chaoyang' }] },
  ]
}
