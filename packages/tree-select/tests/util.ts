import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import TreeSelect from '../src'

/** Vapor has no vnodes, so child elements carry no data there, and a render only follows what it has read. */
export const isVapor = !!(TreeSelect as any).__vapor

export const prefix = 'vc-tree-select'

export async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 5))
  await nextTick()
}

export const query = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
export const queryAll = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
export const texts = (selector: string) => queryAll(selector).map(node => node.textContent)

export const titles = () => texts(`.${prefix}-tree-title`)
export const tags = () => texts(`.${prefix}-selection-item-content`)
export function treeNode(title: string) {
  return queryAll(`.${prefix}-tree-treenode`).find(node => node.querySelector(`.${prefix}-tree-title`)?.textContent === title)!
}

export async function clickNode(title: string, part = 'node-content-wrapper') {
  treeNode(title).querySelector<HTMLElement>(`.${prefix}-tree-${part}`)!.click()
  await flush()
}

const KEY_CODES = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27, Backspace: 8 }

export async function press(key: keyof typeof KEY_CODES) {
  const init: any = { key, keyCode: KEY_CODES[key], which: KEY_CODES[key], bubbles: true, cancelable: true }
  query('input').dispatchEvent(new KeyboardEvent('keydown', init))
  await flush()
  query('input').dispatchEvent(new KeyboardEvent('keyup', init))
  await flush()
}

export async function type(value: string) {
  query<HTMLInputElement>('input').value = value
  query('input').dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
}

export function createTreeData(): any[] {
  return [
    {
      title: 'A',
      value: 'a',
      children: [
        { title: 'A1', value: 'a1', children: [{ title: 'A11', value: 'a11' }, { title: 'A12', value: 'a12' }] },
        { title: 'A2', value: 'a2' },
      ],
    },
    { title: 'B', value: 'b' },
  ]
}

/** Not virtual by default, as jsdom has no layout */
export async function mountSelect(props: Record<string, any> = {}, slots?: any) {
  const wrapper = mount(TreeSelect as any, {
    props: { treeData: createTreeData(), virtual: false, ...props },
    slots,
    attachTo: document.body,
  })
  await flush()
  return wrapper
}

/** A node for a render function in both modes */
export const element = (tag: string, text: any, attrs?: Record<string, any>) => h(tag, attrs, String(text))
