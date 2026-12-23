import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import VirtualList from '../src'

const createData = (count: number) => Array.from({ length: count }, (_, id) => ({ id }))

// `itemHeight` is the least height of a row. The real ones may be higher, then a list that
// is not virtual can scroll too.
describe('height of the content while not virtual', () => {
  let rowHeight = 30

  beforeEach(() => {
    rowHeight = 30
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return rowHeight * (this.classList.contains('row') ? 1 : this.querySelectorAll('.row').length)
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function flush() {
    for (let i = 0; i < 6; i++)
      await nextTick()
  }

  async function genList(count: number, itemHeight: number) {
    const wrapper = mount(VirtualList as any, {
      props: { data: createData(count), height: 100, itemHeight, itemKey: 'id' },
      slots: { default: ({ item }: any) => <div class="row">{item.id}</div> },
      attachTo: document.body,
    })
    await flush()
    const holder = wrapper.find('.vc-virtual-list-holder').element
    return { wrapper, holder, getTop: () => (wrapper.vm as any).getScrollInfo().y }
  }

  it.each([[4, 20], [8, 140]])('scrolls no further than the content once only %i rows are left', async (count, top) => {
    const { wrapper, holder, getTop } = await genList(100, 10)
    ;(wrapper.vm as any).scrollTo(1000)
    await flush()
    expect(getTop()).toBe(1000)

    await wrapper.setProps({ data: createData(count) })
    await flush()
    expect(wrapper.findAll('.row')).toHaveLength(count)
    expect(holder.scrollTop).toBe(top)
    expect(getTop()).toBe(top)
    wrapper.unmount()
  })

  it('stays at the top when the only row is higher than expected', async () => {
    rowHeight = 500
    const { wrapper, holder, getTop } = await genList(1, 20)
    expect(holder.scrollTop).toBe(0)
    expect(getTop()).toBe(0)
    wrapper.unmount()
  })
})
