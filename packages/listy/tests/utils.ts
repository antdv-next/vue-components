import type { ListyRef } from '../src'
import { vi } from 'vitest'
import { nextTick } from 'vue'

export interface Item {
  id: number
  group?: any
}

/** `groupSize` items for each group. The ids start at 0. */
export function createItems(count: number, groupSize = 5): Item[] {
  return Array.from({ length: count }, (_, id) => ({ id, group: `G${Math.floor(id / groupSize)}` }))
}

export const HEADER_HEIGHT = 30
export const ROW_HEIGHT = 20

/** Layout for jsdom, in a list with the height 100. */
export function mockLayout() {
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('vc-listy-group-header') ? HEADER_HEIGHT : ROW_HEIGHT
  })
}

/** Everything the list does in later ticks: measuring, scrolling to a target, teleporting. */
export async function flush() {
  for (let i = 0; i < 20; i++)
    await nextTick()
}

export function createScroller(getList: () => ListyRef | null | undefined) {
  return async (config: any) => {
    getList()!.scrollTo(config)
    await flush()
  }
}

/** Where a row is within the visible area, or `undefined` if it is not rendered. */
export function getTop(selector: string, text: string) {
  const holder = document.querySelector<HTMLElement>('.vc-listy-holder')!
  const inner = holder.querySelector<HTMLElement>('.vc-listy-holder-inner')!
  let top = Number.parseFloat(inner.style.transform.slice('translateY('.length)) - holder.scrollTop
  for (const row of inner.querySelectorAll<HTMLElement>(':scope > .vc-listy-item, :scope > .vc-listy-group-header')) {
    if (row.matches(selector) && row.textContent === text)
      return top
    top += row.offsetHeight
  }
}
