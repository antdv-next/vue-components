import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineVaporComponent, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { Popup } from '../../src'
import { fire, getPopup, settle, shownText } from '../utils'
import Counter from './Counter.vue'
import Host from './Host.vue'

const find = (selector: string) => document.querySelector<HTMLElement>(selector)!
const describedBy = (selector = '.target') => find(selector).getAttribute('aria-describedby')

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('tooltip in a plain Vapor app', () => {
  it('opens and closes, and describes the target meanwhile', async () => {
    const onVisibleChange = vi.fn()
    const onClick = vi.fn()
    const { state } = mountVapor(Host, { options: { overlay: 'tip', id: 'tip-id', onVisibleChange }, onClick })
    await settle()
    expect(getPopup()).toBeNull()
    expect(describedBy()).toBeNull()
    fire(find('.target'), 'click')
    expect(onClick).toHaveBeenCalledTimes(1)

    fire(find('.target'), 'mouseenter')
    await settle()
    expect(shownText()).toBe('tip')
    expect(describedBy()).toBe('tip-id')
    expect(find('#tip-id').getAttribute('role')).toBe('tooltip')
    expect(find('.target').dataset.open).toBe('true')

    fire(find('.target'), 'mouseleave')
    await settle(200)
    expect(shownText()).toBeUndefined()
    expect(find('.target').hasAttribute('aria-describedby')).toBe(false)
    expect(onVisibleChange.mock.calls).toEqual([[true], [false]])

    // The child is free to describe itself later, too
    state.description = 'late'
    await settle()
    state.options = { overlay: 'tip', visible: true }
    await settle()
    expect(shownText()).toBe('tip')
  })

  it('keeps the own description of the target, and of another one', async () => {
    const options = { overlay: 'tip', id: 'tip-id' }
    const { state } = mountVapor(Host, { options: { ...options, visible: true }, description: 'own' })
    await settle()
    expect(describedBy()).toBe('own tip-id')
    state.options = { ...options, visible: false }
    await settle()
    expect(describedBy()).toBe('own')
    state.options = { ...options, visible: true }
    await settle()
    expect(describedBy()).toBe('own tip-id')
    state.options = { id: 'tip-id', visible: true }
    await settle()
    expect(describedBy()).toBe('own')
  })

  it('reads the description of the target when it opens', async () => {
    const { state } = mountVapor(Host, { options: { overlay: 'tip', visible: false }, description: 'own' })
    await settle()
    state.description = 'changed'
    await settle()
    expect(describedBy()).toBe('changed')
    state.target = 'other'
    await settle()
    expect(describedBy()).toBe('other')
    state.options = { overlay: 'tip', visible: true }
    await settle()
    expect(describedBy()).toBe('other test-id')
  })

  it('leaves the description of the target alone once it is closed', async () => {
    const options = { overlay: 'tip', id: 'tip-id' }
    const { state } = mountVapor(Host, { options: { ...options, visible: true }, description: 'own' })
    await settle()
    state.options = { ...options, visible: false }
    await settle()
    expect(describedBy()).toBe('own')
    state.description = 'changed'
    await settle()
    expect(describedBy()).toBe('changed')
    state.target = 'other'
    await settle()
    expect(describedBy()).toBe('other')
    state.target = 'button'
    state.description = undefined
    await settle()
    expect(describedBy()).toBeNull()
    state.options = { ...options, visible: true }
    await settle()
    expect(describedBy()).toBe('tip-id')
    state.options = { ...options, visible: false }
    await settle()
    expect(describedBy()).toBeNull()
  })

  it('describes and follows a component', async () => {
    const { state, instance } = mountVapor(Host, { options: { overlay: 'tip' }, target: 'component' })
    await settle()
    expect(instance.tooltip.nativeElement).toBe(find('label'))
    fire(find('input'), 'mouseenter')
    await settle()
    expect(shownText()).toBe('tip')
    expect(describedBy('input')).toBe('test-id')
    expect(describedBy('label')).toBeNull()

    state.target = 'button'
    await settle()
    expect(instance.tooltip.nativeElement).toBe(find('button'))
    expect(describedBy('button')).toBe('test-id')
  })

  it('renders each kind of overlay, and changes between them', async () => {
    const Bold = defineVaporComponent(() => template('<b>component</b>')())
    const { state } = mountVapor(Host, { options: { visible: true, overlay: 'text' } })
    await settle()
    expect(shownText()).toBe('text')
    for (const [overlay, text] of [
      [Bold, 'component'],
      [() => 'function', 'function'],
      [() => template('<p>dom</p>')(), 'dom'],
      [['a', 1], 'a1'],
      [0, '0'],
      [null, ''],
      [Counter, '0'],
    ] as any[]) {
      state.options = { visible: true, overlay }
      await settle()
      expect(shownText()).toBe(text)
    }
  })

  it('updates the overlay slot and keeps its state', async () => {
    const onGone = vi.fn()
    const { state, instance } = mountVapor(Host, { options: { visible: true }, text: 'one', onGone })
    await settle()
    expect(describedBy()).toBe('test-id')
    fire(find('.counter'), 'click')
    const counter = find('.counter')
    state.text = 'two'
    state.options = { visible: true, classNames: { container: 'c' }, styles: { container: { color: 'red' } } }
    await settle()
    expect(shownText()).toBe('two1')
    expect(find('.counter')).toBe(counter)
    expect(find('.vc-tooltip-container').className).toBe('vc-tooltip-container c')
    expect(find('.vc-tooltip-container').style.color).toBe('red')
    expect(instance.tooltip.popupElement).toBe(getPopup())
    expect(() => instance.tooltip.forceAlign()).not.toThrow()

    state.options = { visible: false, destroyOnHidden: true }
    await settle()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(getPopup()).toBeNull()
  })

  it('renders arrow content', async () => {
    const { state } = mountVapor(Host, { options: { visible: true, overlay: 'tip', arrowContent: 'arrow', classNames: { arrow: 'a' } } })
    await settle()
    expect(find('.vc-tooltip-arrow').outerHTML).toContain('class="vc-tooltip-arrow a"')
    expect(find('.vc-tooltip-arrow').textContent).toBe('arrow')
    state.options = { visible: true, overlay: 'tip', showArrow: false }
    await settle()
    expect(find('.vc-tooltip-arrow')).toBeNull()
  })

  it('renders Popup on its own', async () => {
    const { host, state } = mountVapor(Popup, { 'prefixCls': 'p', 'data-a': 'a', 'role': 'note' }, { default: () => document.createTextNode('content') })
    const root = host.firstElementChild!
    expect(root.outerHTML).toContain('class="p-container"')
    expect(root.textContent).toBe('content')
    expect(root.getAttribute('role')).toBe('note')
    delete state.role
    state.id = 'x'
    await settle()
    expect(root.getAttribute('role')).toBe('tooltip')
    expect(root.id).toBe('x')
  })
})

it('leaves nothing behind', () => {
  expect(document.body.innerHTML).toBe('')
})
