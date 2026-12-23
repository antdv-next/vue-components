import { _rs } from '@v-c/resize-observer'
import { nextTick } from 'vue'

export async function flushOverflow() {
  await nextTick()
  await Promise.resolve()
  // Widths are applied from a message, which may take longer than a timer on a busy machine
  await new Promise<void>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      resolve()
    }
    channel.port2.postMessage(undefined)
  })
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

function mockWidth(element: Element, width: number) {
  for (const key of ['clientWidth', 'offsetWidth'])
    Object.defineProperty(element, key, { configurable: true, value: width })
  element.getBoundingClientRect = () => ({ width, height: 20 }) as DOMRect
}

/** Gives the elements a width and reports it like the browser does. */
export async function resize(...sizes: [Element | Element[], number][]) {
  const entries = sizes.flatMap(([elements, width]) => [elements].flat().map((target) => {
    mockWidth(target, width)
    return { target } as ResizeObserverEntry
  }))
  _rs!(entries)
  await flushOverflow()
}

const cls = 'vc-overflow-item'

export function getItems(root: Element) {
  return Array.from(root.children)
    .filter(node => node.classList.contains(cls) && !/-(?:rest|prefix|suffix)\b/.test(node.className)) as HTMLElement[]
}

export function getExtra(root: Element, name: 'rest' | 'prefix' | 'suffix') {
  return root.querySelector<HTMLElement>(`.${cls}-${name}`)
}

export function getVisible(root: Element) {
  return getItems(root).filter(node => node.getAttribute('aria-hidden') !== 'true').map(node => node.textContent)
}
