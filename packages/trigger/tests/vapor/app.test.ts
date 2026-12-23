import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineVaporComponent, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { fire, getPopups, settle, shownText } from '../utils'
import Counter from './Counter.vue'
import Host from './Host.vue'
import UniqueHost from './UniqueHost.vue'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const placements = { bottom: { points: ['tl', 'bl'] }, top: { points: ['bl', 'tl'] } }

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('trigger in a plain Vapor app', () => {
  it('opens and closes by click, and keeps the listeners of the target', async () => {
    const calls: any[] = []
    const { host } = mountVapor(Host, {
      options: { action: 'click', popup: 'popup', onOpenChange: (open: boolean) => calls.push(open), afterOpenChange: (open: boolean) => calls.push(`after ${open}`) },
      onClick: () => calls.push('click'),
    })
    await settle()
    expect(getPopups()).toHaveLength(0)

    fire(find('.target'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
    expect(host.contains(getPopups()[0])).toBe(false)
    expect(find('.target').dataset.open).toBe('true')
    // One listener of the target itself, one passed through the trigger
    expect(calls).toEqual(['click', true, 'click', 'after true'])

    calls.length = 0
    fire(document.body, 'mousedown')
    await settle()
    expect(shownText()).toEqual([])
    expect(find('.target').dataset.open).toBe('false')
    expect(calls).toEqual([false, 'after false'])
  })

  it('renders each kind of content, and changes between them', async () => {
    const onGone = vi.fn()
    const options = { popupVisible: true }
    const Bold = defineVaporComponent(() => template('<b>component</b>')())
    const { state } = mountVapor(Host, { options: { ...options, popup: 'text' } })
    await settle()
    expect(shownText()).toEqual(['text'])
    for (const [popup, text] of [
      [Bold, 'component'],
      [() => 'function', 'function'],
      [() => template('<p>dom</p>')(), 'dom'],
      [['a', 1], 'a1'],
      [null, ''],
      [Counter, '0'],
    ] as any[]) {
      state.options = { ...options, popup }
      await settle()
      expect(shownText()).toEqual([text])
    }
    state.onGone = onGone
    state.text = 'slot'
    await settle()
    expect(shownText()).toEqual(['slot0'])
    state.text = undefined
    await settle()
    expect(shownText()).toEqual(['0'])
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it('updates the content and keeps its state', async () => {
    const { state, instance } = mountVapor(Host, { options: { popupVisible: true }, text: 'one' })
    await settle()
    const counter = find('.counter')
    fire(counter, 'click')
    state.text = 'two'
    instance.trigger.forceAlign()
    await settle()
    state.options = { popupVisible: false }
    await settle()
    expect(shownText()).toEqual([])
    state.options = { popupVisible: true }
    await settle()
    expect(shownText()).toEqual(['two1'])
    expect(find('.counter')).toBe(counter)
  })

  it.each(['button', 'component', 'slot'] as const)('aligns to the target, a %s', async (target) => {
    const { state, instance } = mountVapor(Host, {
      target,
      options: { action: 'click', popup: 'popup', popupPlacement: 'bottom', builtinPlacements: placements },
    })
    await settle()
    const element = find(target === 'component' ? '.inner' : '.target')
    element.getBoundingClientRect = () => new DOMRect(10, 20, 100, 30)
    expect(instance.trigger.nativeElement).toBe(element)
    fire(find('.target'), 'click')
    await settle()
    const [popup] = getPopups()
    expect(instance.trigger.popupElement).toBe(popup)
    expect(popup.style).toMatchObject({ left: '10px', top: '50px' })
    expect(popup.classList).toContain('vc-trigger-popup-placement-bottom')
    expect(find('.target').dataset.open).toBe('true')

    state.options = { ...state.options, popupPlacement: 'top' }
    await settle()
    expect(popup.style.bottom || popup.style.top).toBe('20px')
    expect(popup.classList).toContain('vc-trigger-popup-placement-top')

    element.getBoundingClientRect = () => new DOMRect(40, 20, 100, 30)
    instance.trigger.forceAlign()
    await settle()
    expect(popup.style.left).toBe('40px')
  })

  it('follows another target', async () => {
    const { state, instance } = mountVapor(Host, { options: { action: 'click', popup: 'popup' } })
    await settle()
    state.target = 'input'
    await settle()
    expect(instance.trigger.nativeElement).toBe(find('input'))
    fire(find('input'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
  })

  it('keeps the outer popup open while the pointer is in the nested one', async () => {
    const hover = { action: 'hover', mouseLeaveDelay: 0.1 }
    mountVapor(Host, { options: hover, text: 'outer', nested: { ...hover, popup: 'inner' } })
    await settle()
    fire(find('.target'), 'mouseenter')
    await settle()
    fire(find('.nested'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['outer0', 'inner'])

    const [outer, inner] = getPopups()
    fire(find('.target'), 'mouseleave')
    fire(outer, 'mouseenter')
    fire(outer, 'mouseleave', { relatedTarget: inner })
    fire(inner, 'mouseenter')
    await settle(200)
    expect(shownText()).toEqual(['outer0', 'inner'])

    fire(inner, 'mouseleave')
    await settle(200)
    expect(shownText()).toEqual([])
  })

  it('renders into a container, before it opens and until it is closed', async () => {
    const container = document.body.appendChild(document.createElement('section'))
    const options = { popup: 'popup', forceRender: true, autoDestroy: true, getPopupContainer: () => container }
    const { state } = mountVapor(Host, { options })
    await settle()
    expect(container.contains(getPopups()[0])).toBe(true)
    expect(shownText()).toEqual([])

    state.options = { ...options, forceRender: false, popupVisible: true }
    await settle()
    expect(shownText()).toEqual(['popup'])
    state.options = { ...options, forceRender: false, popupVisible: false }
    await settle()
    expect(getPopups()).toHaveLength(0)
    container.remove()
  })

  it('has an arrow, a mask and a motion', async () => {
    const popupMotion = { name: 'zoom', onAfterEnter: vi.fn() }
    mountVapor(Host, { options: { popupVisible: true, popup: 'popup', arrow: { content: 'x', className: 'mine' }, mask: true, builtinPlacements: placements, popupPlacement: 'bottom', popupMotion } })
    await settle()
    expect(find('.vc-trigger-popup-arrow.mine').textContent).toBe('x')
    expect(find('.vc-trigger-popup-mask')).toBeTruthy()
    expect(popupMotion.onAfterEnter).toHaveBeenCalledTimes(1)
  })

  it('moves one popup between the targets of a provider', async () => {
    const { state } = mountVapor(UniqueHost, { keys: ['a', 'b'], suffix: '-' })
    await settle()
    fire(find('.a'), 'mouseenter')
    await settle()
    const [popup] = getPopups()
    expect(shownText()).toEqual(['a-0'])
    state.suffix = '+'
    await settle()
    expect(shownText()).toEqual(['a+0'])

    fire(find('.a'), 'mouseleave')
    fire(find('.b'), 'mouseenter')
    await settle(200)
    expect(getPopups()).toEqual([popup])
    expect(shownText()).toEqual(['b+0'])

    state.keys = ['a']
    await settle(200)
    expect(shownText()).toEqual([])
  })

  it('leaves nothing behind when it unmounts', async () => {
    const onGone = vi.fn()
    const remove = vi.spyOn(window, 'removeEventListener')
    const { state } = mountVapor(Host, { options: { popupVisible: true, mask: true }, text: 'text', nested: { popupVisible: true, popup: 'inner' }, onGone })
    await settle()
    expect(shownText()).toEqual(['text0', 'inner'])
    state.gone = true
    await settle()
    expect(getPopups()).toHaveLength(0)
    expect(find('.vc-trigger-popup-mask')).toBeNull()
    expect(find('.target')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(remove.mock.calls.map(([type]) => type)).toContain('scroll')
  })
})
