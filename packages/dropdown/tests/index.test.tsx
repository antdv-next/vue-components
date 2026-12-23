import type { DropdownProps } from '../src'
import Tooltip from '@v-c/tooltip'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onMounted, ref, shallowReactive, shallowRef } from 'vue'
import Dropdown from '../src'
import { cleanup, fire, getPopup, mountDropdown, settle, shownText } from './utils'

const isVapor = !!(Dropdown as any).__vapor
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!

function pressKey(keyCode: number) {
  const event = new KeyboardEvent('keydown', { keyCode, cancelable: true } as any)
  window.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('dropdown', () => {
  it('opens by hover by default, and has the class of an open target meanwhile', async () => {
    const onOpenChange = vi.fn()
    mountDropdown(() => (
      <Dropdown overlay={<div class="menu">menu</div>} mouseLeaveDelay={0.1} onOpenChange={onOpenChange}>
        <button class="target">target</button>
      </Dropdown>
    ))
    await settle()
    expect(getPopup()).toBeNull()
    expect(find('.target').className).toBe('target')

    fire(find('.target'), 'mouseenter')
    await settle()
    expect(shownText()).toBe('menu')
    expect(find('.target').className).toBe('target vc-dropdown-open')
    fire(find('.target'), 'mouseleave')
    await settle(200)
    expect(shownText()).toBeUndefined()
    expect(find('.target').className).toBe('target')
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('renders the popup', async () => {
    const state = shallowReactive<DropdownProps>({
      open: true,
      arrow: true,
      overlayClassName: 'own',
      overlayStyle: { color: 'red' },
      builtinPlacements: { bottomLeft: { points: ['tl', 'bl'] }, topLeft: { points: ['bl', 'tl'] } },
    })
    mountDropdown(() => <Dropdown overlay={<div class="menu">menu</div>} {...state}><button>target</button></Dropdown>)
    await settle()
    const popup = getPopup()
    expect(popup.className).toBe('vc-dropdown own vc-dropdown-show-arrow vc-dropdown-placement-bottomLeft')
    expect(popup.style.color).toBe('red')
    expect(Array.from(popup.children, el => el.outerHTML)).toEqual(['<div class="vc-dropdown-arrow"></div>', '<div class="menu">menu</div>'])
    expect(find('button').outerHTML).toBe('<button class="vc-dropdown-open">target</button>')

    Object.assign(state, { arrow: false, overlayClassName: 'other', overlayStyle: { top: '1px' }, placement: 'topLeft' })
    await settle()
    expect(popup.className).toBe('vc-dropdown other vc-dropdown-placement-topLeft')
    expect(popup.style.color).toBe('')
    expect(Array.from(popup.children, el => el.className)).toEqual(['menu'])

    state.prefixCls = 'my'
    await settle()
    expect(find('button').className).toBe('my-open')
    expect(find('.my').className).toBe('my other my-placement-topLeft')

    state.openClassName = 'opened'
    await settle()
    expect(find('button').className).toBe('opened')
    state.open = false
    await settle()
    expect(find('button').className).toBe('')
  })

  it('uses `placements` without `builtinPlacements`', async () => {
    const placements = { bottomLeft: { points: ['tl', 'bl'], offset: [3, 5] } }
    const onPopupAlign = vi.fn()
    mountDropdown(() => <Dropdown open placements={placements} onPopupAlign={onPopupAlign} overlay={<div />}><button /></Dropdown>)
    await settle()
    expect(onPopupAlign.mock.calls.at(-1)![1]).toMatchObject(placements.bottomLeft)
  })

  it('renders each kind of overlay, and changes between them', async () => {
    const Panel = defineComponent({ props: { text: String }, setup: props => () => <i>{props.text}</i> })
    const text = ref('one')
    const overlay = shallowRef<any>(<div>vnode</div>)
    mountDropdown(() => <Dropdown open overlay={overlay.value}><button /></Dropdown>)
    await settle()
    expect(shownText()).toBe('vnode')
    overlay.value = () => <Panel text={text.value} />
    await settle()
    expect(shownText()).toBe('one')
    const panel = find('i')
    text.value = 'two'
    await settle()
    expect(shownText()).toBe('two')
    // In Vapor what the function reads makes it run again, and create its nodes
    if (!isVapor)
      expect(find('i')).toBe(panel)
    overlay.value = <Panel text="vnode" />
    await settle()
    expect(shownText()).toBe('vnode')
    overlay.value = <ul>list</ul>
    await settle()
    expect(shownText()).toBe('list')
  })

  it('renders an overlay slot in place of the prop', async () => {
    const text = ref('slot')
    mountDropdown(() => (
      <Dropdown open arrow overlay={<div>prop</div>}>
        {{ default: () => <button />, overlay: () => <div tabindex="-1" class="menu">{text.value}</div> }}
      </Dropdown>
    ))
    await settle()
    expect(Array.from(getPopup().children, el => el.className)).toEqual(['vc-dropdown-arrow', 'menu'])
    text.value = 'new'
    await settle()
    expect(shownText()).toBe('new')
    pressKey(9)
    expect(document.activeElement).toBe(find('.menu'))
  })

  it('closes by a click on the overlay, unless it is controlled', async () => {
    const onOverlayClick = vi.fn()
    const onOpenChange = vi.fn()
    const open = ref<boolean>()
    mountDropdown(() => (
      <Dropdown trigger={['click']} open={open.value} overlay={<div class="menu">menu</div>} onOverlayClick={onOverlayClick} onOpenChange={onOpenChange}>
        <button />
      </Dropdown>
    ))
    // Vue ignores an event that is as old as the listener
    await settle()
    fire(find('button'), 'click')
    await settle()
    expect(shownText()).toBe('menu')
    fire(find('.menu'), 'click')
    await settle()
    expect(shownText()).toBeUndefined()
    expect(onOverlayClick).toHaveBeenCalledTimes(1)
    expect(onOverlayClick.mock.calls[0][0].target).toBe(find('.menu'))
    expect(onOpenChange.mock.calls).toEqual([[true]])

    open.value = true
    await settle()
    fire(find('.menu'), 'click')
    await settle()
    expect(shownText()).toBe('menu')
    expect(onOverlayClick).toHaveBeenCalledTimes(2)
  })

  it('opens at the pointer, and closes by a click', async () => {
    mountDropdown(() => (
      <Dropdown trigger={['contextMenu']} alignPoint placements={{ bottomLeft: { points: ['tl', 'bl'] } }} overlay={<div class="menu">menu</div>}>
        <button />
      </Dropdown>
    ))
    await settle()
    fire(find('button'), 'contextmenu', { clientX: 20, clientY: 30 })
    await settle()
    expect(shownText()).toBe('menu')
    expect([getPopup().style.left, getPopup().style.top]).toEqual(['20px', '30px'])
    fire(document.body, 'mousedown')
    await settle()
    expect(shownText()).toBeUndefined()
  })

  it('uses the given actions', async () => {
    const state = shallowReactive<DropdownProps>({ trigger: 'click', hideAction: ['hover'] })
    mountDropdown(() => <Dropdown {...state} overlay={<div>menu</div>}><button /></Dropdown>)
    await settle()
    fire(find('button'), 'mouseenter')
    await settle()
    expect(shownText()).toBeUndefined()
    fire(find('button'), 'click')
    await settle()
    expect(shownText()).toBe('menu')
    fire(find('button'), 'mouseleave')
    await settle(200)
    expect(shownText()).toBeUndefined()

    state.showAction = ['focus']
    await settle()
    fire(find('button'), 'focus')
    await settle()
    expect(shownText()).toBe('menu')
  })

  it.each([
    [{}, '100px'],
    [{ alignPoint: true }, ''],
    [{ alignPoint: true, minOverlayWidthMatchTrigger: true }, '100px'],
    [{ minOverlayWidthMatchTrigger: false }, ''],
  ])('is as wide as the target with %o: %s', async (props, minWidth) => {
    const rect = vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 20))
    mountDropdown(() => <Dropdown open {...props} overlay={<div />}><button /></Dropdown>)
    await settle()
    expect(getPopup().style.minWidth).toBe(minWidth)
    rect.mockRestore()
  })

  it.each([
    [{ transitionName: 'fade' }, 'fade'],
    [{ transitionName: 'fade', animation: 'slide' }, 'vc-dropdown-slide'],
  ])('animates with %o', async (props, name) => {
    const open = ref(false)
    mountDropdown(() => <Dropdown {...props} open={open.value} overlay={<div />}><button /></Dropdown>)
    await settle()
    open.value = true
    await nextTick()
    await nextTick()
    expect(getPopup().className).toContain(`${name}-`)
  })

  it('renders where it is told to, and destroys the popup', async () => {
    const open = ref(true)
    mountDropdown(() => (
      <div class="box">
        <Dropdown open={open.value} autoDestroy getPopupContainer={node => node.parentElement!} overlay={<div>menu</div>}><button /></Dropdown>
      </div>
    ))
    await settle()
    expect(getPopup().closest('.box')).toBeTruthy()
    open.value = false
    await settle()
    expect(getPopup()).toBeNull()
  })

  it('exposes the trigger', async () => {
    const dropdown = ref()
    mountDropdown(() => <Dropdown ref={dropdown} open overlay={<div />}><button /></Dropdown>)
    await settle()
    expect(dropdown.value.triggerRef.nativeElement).toBe(find('button'))
    expect(dropdown.value.triggerRef.popupElement).toBe(getPopup())
    expect(() => dropdown.value.triggerRef.forceAlign()).not.toThrow()
  })

  it('gives other attributes to the trigger', async () => {
    const onClick = vi.fn()
    const attrs = shallowReactive<any>({ onClick, disabled: true, title: 'not-used' })
    mountDropdown(() => <Dropdown open overlay={<div>menu</div>} {...attrs}><button /></Dropdown>)
    await settle()
    fire(find('button'), 'click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(shownText()).toBeUndefined()
    expect(find('button').outerHTML).toBe('<button class="vc-dropdown-open"></button>')
    delete attrs.disabled
    await settle()
    expect(shownText()).toBe('menu')
  })

  it('shares its target with a tooltip', async () => {
    mountDropdown(() => (
      <Dropdown overlay={<div>menu</div>} trigger={['click']}>
        <Tooltip overlay="tip"><button class="target" /></Tooltip>
      </Dropdown>
    ))
    await settle()
    fire(find('.target'), 'mouseenter')
    await settle()
    expect(shownText('vc-tooltip')).toBe('tip')
    fire(find('.target'), 'click')
    await settle()
    expect(shownText()).toBe('menu')
  })

  it('mounts the target again with another key, and follows another one', async () => {
    const onChildMounted = vi.fn()
    const Child = defineComponent(() => {
      onMounted(onChildMounted)
      return () => <button />
    })
    const key = ref(1)
    const dropdown = ref()
    mountDropdown(() => <Dropdown ref={dropdown} open overlay={<div />}>{key.value < 3 ? <Child key={key.value} /> : <a />}</Dropdown>)
    key.value = 2
    await settle()
    expect(onChildMounted).toHaveBeenCalledTimes(2)
    key.value = 3
    await settle()
    expect(dropdown.value.triggerRef.nativeElement).toBe(find('a'))
    expect(find('a').className).toBe('vc-dropdown-open')
  })
})

describe('dropdown focus', () => {
  it('goes back to the target, also if that is a component with `focus`', async () => {
    const focus = vi.fn()
    const Field = defineComponent({
      setup(_, { expose }) {
        expose({ focus })
        return () => <label><input /></label>
      },
    })
    const isField = ref(true)
    const onOpenChange = vi.fn()
    mountDropdown(() => (
      <Dropdown open onOpenChange={onOpenChange} overlay={<div>menu</div>}>{isField.value ? <Field /> : <button />}</Dropdown>
    ))
    await settle()
    pressKey(27)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)

    isField.value = false
    await settle()
    pressKey(27)
    expect(focus).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(find('button'))
  })

  it('moves to the overlay: by the `focus` of a component, or to its element', async () => {
    const focus = vi.fn()
    const Panel = defineComponent({
      setup(_, { expose }) {
        const item = ref()
        expose({
          focus(options: any) {
            focus(options)
            item.value.focus()
          },
        })
        return () => <ul><li ref={item} tabindex="-1" class="item" /></ul>
      },
    })
    const overlay = shallowRef<any>(<Panel />)
    mountDropdown(() => <Dropdown open arrow autoFocus overlay={overlay.value}><button /></Dropdown>)
    await settle(100)
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]])
    expect(document.activeElement).toBe(find('.item'))

    // Focus is in the overlay already, so another Tab closes
    expect(pressKey(9).defaultPrevented).toBe(false)

    overlay.value = <div tabindex="-1" class="plain" />
    await settle()
    find('button').blur()
    pressKey(9)
    await settle()
    expect(focus).toHaveBeenCalledTimes(1)
  })

  it('moves to a focusable part of the overlay on Tab', async () => {
    mountDropdown(() => <Dropdown open overlay={() => <div><a tabindex="0">link</a></div>}><button /></Dropdown>)
    await settle()
    expect(pressKey(9).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(find('a'))
  })

  it('moves to the element of the current overlay', async () => {
    const overlay = shallowRef<any>(<div tabindex="-1" class="a" />)
    mountDropdown(() => <Dropdown open overlay={overlay.value}><button /></Dropdown>)
    await settle()
    overlay.value = <p tabindex="-1" class="b" />
    await settle()
    expect(pressKey(9).defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(find('.b'))
  })
})
