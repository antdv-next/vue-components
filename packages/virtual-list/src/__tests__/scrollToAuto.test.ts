import { mount } from '@vue/test-utils'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import List from '../List'

function genData(count: number) {
  return Array.from({ length: count }, (_, index) => ({ id: String(index) }))
}

const mocks: Record<string, (this: HTMLElement) => any> = {
  offsetParent: () => document.body,
  offsetHeight() {
    return Number(this.dataset.height ?? 20)
  },
  clientHeight: () => 100,
}
const origins = Object.keys(mocks).map(
  name => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
)

beforeAll(() => {
  Object.entries(mocks).forEach(([name, get]) => {
    Object.defineProperty(HTMLElement.prototype, name, { get, configurable: true })
  })
})

afterAll(() => {
  origins.forEach(([name, descriptor]) => {
    if (descriptor)
      Object.defineProperty(HTMLElement.prototype, name, descriptor)
    else
      delete (HTMLElement.prototype as any)[name]
  })
})

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

async function presetList(tallRow?: string) {
  const wrapper = mount(List, {
    attachTo: document.body,
    props: { component: 'ul', data: genData(100), height: 100, itemHeight: 20, itemKey: 'id' },
    slots: {
      default: ({ item }: any) =>
        h('li', { 'data-height': item.id === tallRow ? 120 : 20 }, item.id),
    },
  })
  await flush()

  return {
    wrapper,
    ul: wrapper.find('.vc-virtual-list-holder').element,
    scrollTo: async (arg: any) => {
      ;(wrapper.vm as any).scrollTo(arg)
      await flush()
    },
  }
}

// react-component/virtual-list#416
describe('virtualList scrollTo auto align', () => {
  it('scrolls when the target is inside the offset area', async () => {
    const { wrapper, ul, scrollTo } = await presetList()
    const offset = ({ align }: any) => (align === 'top' ? 30 : 0)

    // Row 30 starts at 600, 10px below the viewport top, so 20px of it is covered
    await scrollTo(590)
    await scrollTo({ index: 30, offset })
    expect(ul.scrollTop).toBe(570)

    // Already clear of the covered area
    await scrollTo(560)
    await scrollTo({ index: 30, offset })
    expect(ul.scrollTop).toBe(560)
    wrapper.unmount()
  })

  it('keeps the bottom offset for a visible target', async () => {
    const { wrapper, ul, scrollTo } = await presetList()

    // Row 30 ends at 620, right at the viewport bottom
    await scrollTo(520)
    await scrollTo({ index: 30, offset: 10 })
    expect(ul.scrollTop).toBe(530)
    wrapper.unmount()
  })

  it('is stable when the target does not fit with its offsets', async () => {
    const { wrapper, ul, scrollTo } = await presetList()

    // 45 + 20 + 45 is more than the 100px viewport, so both edges can't be clear at once
    for (const from of [590, 0]) {
      await scrollTo(from)
      for (let i = 0; i < 3; i += 1) {
        await scrollTo({ index: 30, offset: 45 })
        expect(ul.scrollTop).toBe(555)
      }
    }
    wrapper.unmount()
  })

  describe('with a row taller than the viewport', () => {
    it('keeps a measured row at the top', async () => {
      const { wrapper, ul, scrollTo } = await presetList('30')

      // Render row 30 first so that it is measured: it takes 600 to 720
      await scrollTo(550)
      for (let i = 0; i < 3; i += 1) {
        await scrollTo({ index: 30 })
        expect(ul.scrollTop).toBe(600)
      }
      wrapper.unmount()
    })

    it('settles at the top when the row is measured during the scroll', async () => {
      const { wrapper, ul, scrollTo } = await presetList('30')

      // By its estimated 20px the row fits, so the first direction is bottom
      for (let i = 0; i < 3; i += 1) {
        await scrollTo({ index: 30 })
        expect(ul.scrollTop).toBe(600)
      }
      wrapper.unmount()
    })

    it('uses the top offset when the row is measured during the scroll', async () => {
      const { wrapper, ul, scrollTo } = await presetList('30')

      await scrollTo({ index: 30, offset: ({ align }: any) => (align === 'top' ? 30 : 10) })
      expect(ul.scrollTop).toBe(570)
      wrapper.unmount()
    })

    it('still goes to the bottom when asked to', async () => {
      const { wrapper, ul, scrollTo } = await presetList('30')

      await scrollTo({ index: 30, align: 'bottom' })
      expect(ul.scrollTop).toBe(620)
      wrapper.unmount()
    })
  })
})
