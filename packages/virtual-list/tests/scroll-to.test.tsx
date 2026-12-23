import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import VirtualList from '../src'

const ROW_HEIGHT = 20
const data = Array.from({ length: 50 }, (_, id) => ({ id }))

// The rows are higher than `itemHeight`, so a scroll only gets to its target if it measures
// the rows it has just rendered before it ends.
describe('scrollTo while not all the rows are measured', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(ROW_HEIGHT)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function flush() {
    for (let i = 0; i < 20; i++)
      await nextTick()
  }

  async function genList() {
    const wrapper = mount(VirtualList as any, {
      props: { data, height: 100, itemHeight: 5, itemKey: 'id' },
      slots: { default: ({ item }: any) => <div class="row">{item.id}</div> },
      attachTo: document.body,
    })
    await flush()
    const list = wrapper.vm as any
    const scrollTo = async (config: any) => {
      list.scrollTo(config)
      await flush()
    }
    /** Where a row is within the visible area. */
    const getTop = (index: number) => {
      const rows = wrapper.findAll('.row').map(row => Number(row.text()))
      expect(rows).toContain(index)
      const { transform } = (wrapper.find('.vc-virtual-list-holder-inner').element as HTMLElement).style
      return Number.parseFloat(transform.slice('translateY('.length)) + rows.indexOf(index) * ROW_HEIGHT - list.getScrollInfo().y
    }
    return { wrapper, scrollTo, getTop }
  }

  it.each([
    ['top', 45, 0],
    ['top', 44, 15],
    ['bottom', 30, 0],
    ['auto', 40, 0],
  ] as const)('aligns to the %s, index %i, offset %i', async (align, index, offset) => {
    const { wrapper, scrollTo, getTop } = await genList()
    await scrollTo({ index, align, offset })
    expect(getTop(index)).toBe(align === 'top' ? offset : 100 - ROW_HEIGHT - offset)
    wrapper.unmount()
  })

  it('goes on for the rows below when only the target is known', async () => {
    const { wrapper, scrollTo, getTop } = await genList()
    await scrollTo({ index: 45, align: 'bottom' })
    await scrollTo(0)
    // Too close to the end, going by the height known before the scroll
    await scrollTo({ index: 45, align: 'top' })
    expect(getTop(45)).toBe(0)
    wrapper.unmount()
  })
})
