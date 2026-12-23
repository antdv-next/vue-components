import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { find, fire, getPopup, pressKey, settle, text } from '../utils'
import Host from './Host.vue'
import Panel from './Panel.vue'

const steps = [{ title: 'one', cover: 'c1' }, { title: 'two', cover: 'c2' }]

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 100, 50))
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('tour in a plain Vapor app', () => {
  it('goes through the steps, and closes', async () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    const onFinish = vi.fn()
    mountVapor(Host, { options: { steps, onChange, onClose, onFinish } })
    await settle()
    expect(text('.vc-tour-title')).toBe('one')
    expect(find('.vc-tour-target-placeholder').style.width).toBe('112px')
    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(text('.vc-tour-title')).toBe('two')
    fire(find('.vc-tour-prev-btn'), 'click')
    await settle()
    pressKey('ArrowRight')
    await settle()
    expect(onChange.mock.calls).toEqual([[1], [0], [1]])
    fire(find('.vc-tour-finish-btn'), 'click')
    await settle()
    expect(getPopup()).toBeNull()
    expect(find('.vc-tour-mask')).toBeNull()
    expect(onClose.mock.calls).toEqual([[1]])
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('draws the mask as SVG', async () => {
    const { state } = mountVapor(Host, { options: { steps } })
    await settle()
    const shapes = () => Array.from(document.querySelectorAll('.vc-tour-mask svg *'))
    expect(shapes().map(el => el.tagName)).toEqual(['defs', 'mask', 'rect', 'rect', 'rect', 'rect', 'rect', 'rect', 'rect'])
    expect(shapes().every(el => el.namespaceURI === 'http://www.w3.org/2000/svg')).toBe(true)
    state.options = { steps: [{ title: 'one', target: null }] }
    await settle()
    expect(shapes()).toHaveLength(4)
    state.options = { steps, animated: true, mask: { color: 'red' } }
    await settle()
    expect(shapes()).toHaveLength(9)
    expect(shapes().every(el => el.namespaceURI === 'http://www.w3.org/2000/svg')).toBe(true)
    expect(find('.vc-tour-placeholder-animated').getAttribute('x')).toBe('4')
    expect(find('svg > rect').getAttribute('fill')).toBe('red')
    state.options = { steps, mask: false }
    await settle()
    expect(shapes()).toHaveLength(0)
  })

  it('keeps the state of the panel slot from step to step', async () => {
    const onGone = vi.fn()
    const { state } = mountVapor(Host, { options: { steps, open: true }, slotted: true, onGone })
    await settle()
    const panel = find('.own')
    expect(panel.textContent).toBe('0/2 one c1 0 ')
    panel.dispatchEvent(new MouseEvent('mouseenter'))
    fire(find('.next'), 'click')
    await settle()
    expect(find('.own')).toBe(panel)
    expect(panel.textContent).toBe('1/2 two c2 1 ')

    state.slotted = false
    await settle()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(text('.vc-tour-title')).toBe('two')
  })

  it('renders `renderPanel`, and disposes of what it made', async () => {
    const onGone = vi.fn()
    const renderPanel = vi.fn((panel: any) => createNode(Panel, () => ({ panel, onGone })))
    const { state } = mountVapor(Host, { options: { steps, renderPanel } })
    await settle()
    expect(text('.own')).toBe('0/2 one c1 0 ')
    fire(find('.next'), 'click')
    await settle()
    expect(text('.own')).toBe('1/2 two c2 0 ')

    state.options = { steps, renderPanel: () => template('<i class="dom">dom</i>')() }
    await settle()
    expect(find('.own')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(renderPanel.mock.calls.length)
    expect(text('.dom')).toBe('dom')
    state.options = { steps }
    await settle()
    expect(find('.dom')).toBeNull()
    expect(text('.vc-tour-title')).toBe('two')
  })

  it('leaves nothing behind once it is unmounted', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const add = vi.spyOn(window, 'addEventListener')
    const { state } = mountVapor(Host, { options: { steps } })
    await settle()
    const types = (spy: any) => new Set(spy.mock.calls.map(([type]: any) => type))
    expect(types(add)).toContain('keydown')
    expect(document.head.textContent).toContain('overflow-y: hidden')
    state.gone = true
    await settle()
    for (const type of types(add))
      expect(types(remove)).toContain(type)
    expect(document.head.textContent).not.toContain('overflow-y: hidden')
    expect(getPopup()).toBeNull()
    expect(find('.vc-tour-mask')).toBeNull()
  })
})

it('leaves the page clean', () => {
  expect(document.body.innerHTML).toBe('')
})
