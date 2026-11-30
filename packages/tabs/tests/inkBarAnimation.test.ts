import type { VueWrapper } from '@vue/test-utils'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Tabs from '../src'

vi.mock('@v-c/resize-observer', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  const { defineComponent } = await import('vue')
  return {
    ...actual,
    default: defineComponent({
      emits: ['resize'],
      setup(_, { slots }) {
        return () => slots.default?.()
      },
    }),
  }
})

const items = [{ key: '1', label: 'First' }, { key: '2', label: 'Second' }]
const animatedClass = 'vc-tabs-ink-bar-animated'
let wrapper: VueWrapper | undefined

function mockTabLayout(widths: number[], heights: number[]) {
  function tabIndex(element: HTMLElement) {
    return items.findIndex(item => item.key === element.dataset.nodeKey)
  }

  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return widths[tabIndex(this)] ?? 0
  })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const index = tabIndex(this)
    return { width: widths[index] ?? 0, height: heights[index] ?? 0, left: Math.max(index, 0) * 100, top: Math.max(index, 0) * 40 } as DOMRect
  })
}

async function advanceFrame() {
  await nextTick()
  await nextTick()
  vi.advanceTimersToNextFrame()
  await nextTick()
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('tabs ink bar animation', () => {
  it.each([
    { tabPosition: 'top', dimension: 'width', position: 'left', first: '40px', second: '160px' },
    { tabPosition: 'left', dimension: 'height', position: 'top', first: '15px', second: '62.5px' },
  ] as const)('measures on mount and preserves the custom indicator dimension on $tabPosition', async ({ tabPosition, dimension, position, first, second }) => {
    mockTabLayout([80, 120], [30, 45])
    wrapper = mount(Tabs, {
      props: { items, tabPosition, animated: true, styles: { indicator: { [dimension]: '16px' } } },
    })
    const inkBar = wrapper.get<HTMLElement>('.vc-tabs-ink-bar').element
    expect(inkBar.style[dimension]).toBe('16px')

    await advanceFrame()
    expect(inkBar.style[dimension]).toBe('16px')
    expect(inkBar.style[position]).toBe(first)
    expect(inkBar.classList.contains(animatedClass)).toBe(true)

    await wrapper.findAll('[role="tab"]')[1].trigger('click')
    await advanceFrame()
    expect(inkBar.style[dimension]).toBe('16px')
    expect(inkBar.style[position]).toBe(second)
    expect(inkBar.classList.contains(animatedClass)).toBe(true)

    await wrapper.setProps({ animated: false })
    expect(inkBar.classList.contains(animatedClass)).toBe(false)
  })

  it('positions a fixed-size indicator on a zero-size tab and animates the first switch', async () => {
    mockTabLayout([80, 0], [30, 0])
    wrapper = mount(Tabs, {
      props: { items, defaultActiveKey: '2', animated: true, indicator: { size: 16 } },
    })
    const inkBar = wrapper.get<HTMLElement>('.vc-tabs-ink-bar').element
    await advanceFrame()

    expect(inkBar.style.width).toBe('16px')
    expect(inkBar.style.left).toBe('100px')
    expect(inkBar.classList.contains(animatedClass)).toBe(true)

    await wrapper.findAll('[role="tab"]')[0].trigger('click')
    await advanceFrame()
    expect(inkBar.style.left).toBe('40px')
    expect(inkBar.classList.contains(animatedClass)).toBe(true)
  })
})
