import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import ExtraRow from './ExtraRow.vue'
import Host from './Host.vue'

const createData = (count: number) => Array.from({ length: count }, (_, id): { id: number, text?: string } => ({ id }))

describe('virtual list in a plain Vapor app', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('tall') ? 100 : 20
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function flush() {
    for (let i = 0; i < 6; i++)
      await nextTick()
  }

  async function genList(props: Record<string, any> = {}) {
    const res = mountVapor(Host, { data: createData(100), ...props })
    await flush()
    const rows = () => [...res.host.querySelectorAll<HTMLElement>('.row')]
    const texts = () => rows().map(row => row.textContent!.trim())
    const list = () => res.instance.getList()
    return { ...res, rows, texts, list }
  }

  it('renders and updates', async () => {
    const { host, state, rows, texts } = await genList({ 'class': 'own', 'style': { color: 'red' }, 'data-x': '1' })
    const root = host.firstElementChild as HTMLElement
    expect(root.className).toBe('vc-virtual-list own')
    expect(root.style.position).toBe('relative')
    expect(root.style.color).toBe('red')
    expect(root.dataset.x).toBe('1')
    expect(texts()).toEqual(['0', '1', '2', '3', '4', '5', '6'])

    const [first] = rows()
    state.label = 'n'
    state.style = undefined
    await flush()
    expect(texts()[1]).toBe('n1')
    expect(rows()[0]).toBe(first)
    expect(root.style.color).toBe('')

    state.data = [{ id: -1 }, ...state.data.slice(0, 2)]
    await flush()
    expect(texts()).toEqual(['n-1', 'n0', 'n1'])
    expect(rows()[1]).toBe(first)
    expect(first.title).toBe('1-0')
  })

  it('follows reactive data', async () => {
    const data = reactive(createData(3))
    const { texts } = await genList({ data })
    data[1].text = 'changed'
    data.push({ id: 3 })
    await flush()
    expect(texts()).toEqual(['0', 'changed', '2'])

    data.splice(0, 1)
    await flush()
    expect(texts()).toEqual(['changed', '2', '3'])
  })

  it('scrolls by its methods and by the holder, and keeps the rows in view', async () => {
    const onScroll = vi.fn()
    const onVirtualScroll = vi.fn()
    const onVisibleChange = vi.fn()
    const { host, rows, texts, list } = await genList({ onScroll, onVirtualScroll, onVisibleChange, scrollWidth: 300 })
    expect(list().nativeElement).toBe(host.firstElementChild)
    const sixth = rows()[5]

    list().scrollTo({ index: 20, align: 'bottom' })
    await flush()
    expect(list().getScrollInfo()).toEqual({ x: 0, y: 320 })
    expect(texts()).toContain('20')

    const holder = host.querySelector('.vc-virtual-list-holder')!
    holder.scrollTop = 61
    holder.dispatchEvent(new Event('scroll'))
    await flush()
    expect(onScroll).toHaveBeenCalledTimes(1)
    expect(onVirtualScroll).toHaveBeenLastCalledWith({ x: 0, y: 61 })
    expect(onVisibleChange.mock.lastCall![0].map((item: any) => item.id)).toEqual([3, 4, 5, 6, 7, 8, 9])
    expect(texts()).toEqual(['3', '4', '5', '6', '7', '8', '9'])
    expect(rows()).not.toContain(sixth)

    const [fourth] = rows()
    list().scrollTo({ left: 40, top: 45 })
    await flush()
    expect(texts()[0]).toBe('2')
    expect(rows()[1]).toBe(fourth)
    expect(fourth.title).toBe('3-40')
    expect(fourth.style.width).toBe('300px')
  })

  it('scrolls with the wheel', async () => {
    const { host, list } = await genList()
    const event = new WheelEvent('wheel', { deltaY: 50, cancelable: true })
    host.querySelector('.vc-virtual-list-holder')!.dispatchEvent(event)
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(event.defaultPrevented).toBe(true)
    expect(list().getScrollInfo().y).toBe(50)
  })

  it('measures a row again after its element is another one', async () => {
    const { state, texts } = await genList()
    expect(texts()).toHaveLength(7)
    state.tall = true
    await flush()
    expect(texts()).toEqual(['0', '1', '2'])
  })

  it('calls the listeners of the rows', async () => {
    const onRow = vi.fn()
    const { rows } = await genList({ onRow })
    rows()[2].click()
    expect(onRow).toHaveBeenCalledWith(2)
  })

  it('renders `extraRender`, and only again for what it reads', async () => {
    const onSetup = vi.fn()
    const onGone = vi.fn()
    const extraRender = vi.fn((info: any): any => createNode(ExtraRow, () => ({ top: info.scrollTop, onSetup, onGone })))
    const { host, state, list } = await genList({ extraRender })
    const extra = () => host.querySelector('.vc-virtual-list-holder-inner')!.lastElementChild!
    expect(extra().outerHTML).toBe('<em>0</em>')

    const element = extra()
    list().scrollTo(500)
    await flush()
    expect(extra()).toBe(element)
    expect(element.textContent).toBe('500')
    expect(extraRender).toHaveBeenCalledTimes(1)
    expect(onSetup).toHaveBeenCalledTimes(1)

    state.extraRender = ({ start, getSize }: any) => `${start} at ${getSize(start).top}`
    await flush()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(host.textContent).toContain('24 at 480')

    state.extraRender = undefined
    await flush()
    expect(host.textContent).not.toContain(' at ')
  })

  it('renders `extraRender` again for other sizes and data', async () => {
    const extraRender = ({ getSize }: any) => `3 at ${getSize(3).top}`
    const { host, state } = await genList({ extraRender })
    expect(host.textContent).toContain('3 at 60')
    state.tall = true
    await flush()
    expect(host.textContent).toContain('3 at 140')
    state.data = [{ id: -1 }, ...state.data]
    await flush()
    expect(host.textContent).toContain('3 at 160')
  })

  it('goes from virtual to not virtual and back', async () => {
    const { host, state, texts } = await genList()
    state.virtual = false
    await flush()
    expect(texts()).toHaveLength(100)
    expect(host.querySelector('.vc-virtual-list-scrollbar')).toBeNull()
    delete state.virtual
    await flush()
    expect(texts()).toHaveLength(7)
    expect(host.querySelector('.vc-virtual-list-scrollbar')).not.toBeNull()
  })

  it('removes its listeners when it is unmounted', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const { host, state, list } = await genList()
    const types = add.mock.calls.map(([type]) => type).filter(type => /mouse|drag|drop/.test(type)).sort()
    expect(types).toEqual(['dragend', 'dragend', 'drop', 'mousemove', 'mouseup'])

    state.gone = true
    await flush()
    expect(host.querySelector('*')).toBeNull()
    expect(list()).toBeFalsy()
    expect(remove.mock.calls.map(([type]) => type).filter(type => types.includes(type)).sort()).toEqual(types)
  })
})
