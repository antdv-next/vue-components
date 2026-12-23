import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { fire, getPopup, settle, shownText } from '../utils'
import Host from './Host.vue'
import Panel from './Panel.vue'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!

function pressKey(keyCode: number, target: EventTarget = window) {
  const event = new KeyboardEvent('keydown', { keyCode, bubbles: true, cancelable: true } as any)
  target.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('dropdown in a plain Vapor app', () => {
  it('opens and closes, and marks the target meanwhile', async () => {
    const onOpenChange = vi.fn()
    const onOverlayClick = vi.fn()
    const onClick = vi.fn()
    const { state } = mountVapor(Host, { options: { trigger: ['click'], onOpenChange, onOverlayClick }, text: 'menu', onClick })
    await settle()
    expect(getPopup()).toBeNull()
    expect(find('.target').className.trim()).toBe('target')

    fire(find('.target'), 'click')
    await settle()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(shownText()).toBe('menu0')
    expect(find('.target').className).toBe('target vc-dropdown-open')

    fire(find('li'), 'click')
    await settle()
    expect(shownText()).toBeUndefined()
    expect(find('.target').className.trim()).toBe('target')
    expect(onOverlayClick).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls).toEqual([[true]])

    state.options = { open: true, openClassName: 'opened', arrow: true, prefixCls: 'my' }
    await settle()
    expect(find('.target').className).toBe('target opened')
    expect(find('.my').className).toContain('my-show-arrow')
    expect(find('.my-arrow')).toBeTruthy()
  })

  it('moves focus into the overlay by its own `focus`, and back', async () => {
    const onFocused = vi.fn()
    const onOpenChange = vi.fn()
    const { state } = mountVapor(Host, { options: { trigger: ['click'], onOpenChange }, text: 'menu', onFocused })
    await settle()
    fire(find('.target'), 'click')
    await settle()
    expect(pressKey(9).defaultPrevented).toBe(true)
    expect(onFocused).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(find('li'))

    pressKey(27, find('li'))
    await settle()
    expect(document.activeElement).toBe(find('.target'))
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(shownText()).toBeUndefined()

    state.options = { ...state.options, autoFocus: true }
    fire(find('.target'), 'click')
    await settle(100)
    expect(onFocused).toHaveBeenLastCalledWith({ preventScroll: true })
    expect(document.activeElement).toBe(find('li'))

    // Tab in the overlay closes
    expect(pressKey(9).defaultPrevented).toBe(false)
    await settle()
    expect(shownText()).toBeUndefined()
    expect(document.activeElement).toBe(find('.target'))
  })

  it.each([
    ['component', 'input'],
    ['link', 'a'],
  ] as const)('gives focus back to the target, a %s', async (target, focused) => {
    const { state, instance } = mountVapor(Host, { options: { open: true }, text: 'menu' })
    state.target = target
    await settle()
    expect(instance.dropdown.triggerRef.nativeElement).toBe(find('.target'))
    expect(find('.target').className).toBe('target vc-dropdown-open')
    pressKey(27)
    expect(document.activeElement).toBe(find(focused))
  })

  it('renders each kind of overlay, and moves focus into it', async () => {
    const onFocused = vi.fn()
    const { state } = mountVapor(Host, { options: { open: true, overlay: () => createNode(Panel, () => ({ label: 'created', onFocused })) } })
    await settle()
    expect(shownText()).toBe('created0')
    pressKey(9)
    expect(onFocused).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(find('li'))

    state.options = { open: true, overlay: () => template('<p tabindex="-1">dom</p>')() }
    await settle()
    expect(shownText()).toBe('dom')

    state.options = { open: true, overlay: 'text' }
    await settle()
    expect(shownText()).toBe('text')
  })

  it('moves focus into an element that a function creates', async () => {
    mountVapor(Host, { options: { open: true, overlay: () => template('<p tabindex="-1">dom</p>')() } })
    await settle()
    expect(pressKey(9).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(find('p'))
  })

  it('updates the overlay slot and keeps its state', async () => {
    const onGone = vi.fn()
    const { state } = mountVapor(Host, { options: { open: true }, text: 'one', onGone })
    await settle()
    const item = find('li')
    fire(item, 'mouseenter')
    state.text = 'two'
    state.options = { open: true, overlayClassName: 'own', overlayStyle: { color: 'red' }, arrow: true }
    await settle()
    expect(shownText()).toBe('two1')
    expect(find('li')).toBe(item)
    expect(getPopup().classList).toContain('own')
    expect(getPopup().style.color).toBe('red')

    state.options = { open: false, autoDestroy: true }
    await settle()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(getPopup()).toBeNull()
  })

  it('stops to listen once it is unmounted', async () => {
    const remove = vi.spyOn(window, 'removeEventListener')
    const add = vi.spyOn(window, 'addEventListener')
    const count = (spy: any) => spy.mock.calls.filter(([type]: any) => type === 'keydown').length
    const { state } = mountVapor(Host, { options: { open: true }, text: 'menu' })
    await settle()
    expect(count(add)).toBeGreaterThan(0)
    state.gone = true
    await settle()
    expect(count(remove)).toBe(count(add))
    vi.restoreAllMocks()
  })
})

it('leaves nothing behind', () => {
  expect(document.body.innerHTML).toBe('')
})
