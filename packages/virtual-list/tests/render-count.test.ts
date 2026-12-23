import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import CountHost from './fixtures/CountHost.vue'

const createData = (count: number) => Array.from({ length: count }, (_, id) => ({ id }))

describe('row renders', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** `counts()` gives the rows that rendered since the last call, by their slot and by their component. */
  async function genHost(props: Record<string, any> = {}) {
    let slots: number[] = []
    let rows: number[] = []
    const wrapper = mount(CountHost as any, {
      props: {
        data: createData(100),
        onSlot: (id: number) => slots.push(id),
        onRender: (id: number) => rows.push(id),
        ...props,
      },
    })
    const flush = async () => {
      for (let i = 0; i < 4; i++)
        await nextTick()
    }
    await flush()
    const counts = async () => {
      await flush()
      // Vapor adds rows from the last one to the first
      const res = { slots: slots.sort((a, b) => a - b), rows: rows.sort((a, b) => a - b) }
      slots = []
      rows = []
      return res
    }
    const titles = () => wrapper.findAll('section').map(section => section.attributes('title'))
    const scrollTo = (arg: any) => (wrapper.vm as any).scrollTo(arg)
    return { wrapper, counts, titles, scrollTo }
  }

  const visible = [0, 1, 2, 3, 4, 5, 6]

  it.each([true, false])('renders each row once at mount, virtual=%s', async (virtual) => {
    const data = createData(100)
    const { counts, wrapper } = await genHost({ data, virtual })
    const ids = virtual ? visible : data.map(({ id }) => id)
    expect(await counts()).toEqual({ slots: ids, rows: ids })
    wrapper.unmount()
  })

  it('renders no row again once the heights are known', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(30)
    const { counts, scrollTo, titles, wrapper } = await genHost()
    expect(await counts()).toEqual({ slots: visible, rows: visible })
    expect(titles()).toEqual(['0', '1', '2:undefined', '3', '4'])

    scrollTo(100)
    // Row 7 was there for the time its height was taken as 20
    expect((await counts()).rows).toEqual([5, 6, 7])
    expect(titles()).toEqual(['3', '4', '5', '6', '7'])
    wrapper.unmount()
  })

  it('renders only the rows that a scroll adds', async () => {
    const { counts, scrollTo, titles, wrapper } = await genHost({ active: 1 })
    await counts()

    // Stays in the first row
    scrollTo(1)
    expect(await counts()).toEqual({ slots: [], rows: [] })

    scrollTo(20)
    expect(await counts()).toEqual({ slots: [7], rows: [7] })
    expect(titles()).toEqual(['1', '2:1', '3', '4', '5', '6', '7'])

    scrollTo(60)
    expect(await counts()).toEqual({ slots: [8, 9], rows: [8, 9] })

    scrollTo(40)
    expect(await counts()).toEqual({ slots: [2], rows: [2] })
    expect(titles()).toEqual(['2:1', '3', '4', '5', '6', '7', '8'])

    scrollTo(1000)
    expect(await counts()).toEqual({ slots: [50, 51, 52, 53, 54, 55, 56], rows: [50, 51, 52, 53, 54, 55, 56] })
    wrapper.unmount()
  })

  it('renders no row again for what the slot does not use', async () => {
    const { counts, scrollTo, wrapper } = await genHost({ scrollWidth: 300 })
    await counts()

    await wrapper.setProps({ listStyle: { color: 'red' } })
    expect(await counts()).toEqual({ slots: [], rows: [] })

    scrollTo({ left: 40 })
    expect(await counts()).toEqual({ slots: [], rows: [] })

    await wrapper.setProps({ scrollWidth: 400 })
    expect(await counts()).toEqual({ slots: [], rows: [] })

    await wrapper.setProps({ extraRender: ({ scrollTop }: any) => `top ${scrollTop}` })
    scrollTo(1)
    expect(await counts()).toEqual({ slots: [], rows: [] })
    expect(wrapper.text()).toContain('top 1')
    wrapper.unmount()
  })

  it('renders only the row that reads a changed state', async () => {
    const { counts, titles, wrapper } = await genHost({ active: 1 })
    await counts()
    await wrapper.setProps({ active: 5 })
    expect(await counts()).toEqual({ slots: [2], rows: [] })
    expect(titles()[2]).toBe('2:5')
    wrapper.unmount()
  })

  it('keeps the rows of items that are still there when the data is replaced', async () => {
    const data = createData(100)
    const { counts, titles, wrapper } = await genHost({ data })
    await counts()

    await wrapper.setProps({ data: [...data, { id: 100 }] })
    expect((await counts()).rows).toEqual([])

    await wrapper.setProps({ data: [{ id: -1 }, ...data] })
    expect((await counts()).rows).toEqual([-1])
    expect(titles()).toEqual(['0', '1', '2', '3:undefined', '4', '5', '6'])
    wrapper.unmount()
  })
})
