import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Trigger from '../src'
import { cleanup, fire, getPopups, isShown, mountTrigger, settle, shownText } from './utils'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('actions', () => {
  it('toggles by click and reports it', async () => {
    const calls: any[] = []
    const log = (name: string) => (open: boolean) => calls.push([name, open])
    const wrapper = mountTrigger(() => (
      <Trigger
        action={['click']}
        popup="popup"
        onOpenChange={log('open')}
        onPopupVisibleChange={log('visible')}
        afterOpenChange={log('after')}
        afterPopupVisibleChange={log('afterVisible')}
      >
        <button />
      </Trigger>
    ))
    expect(getPopups()).toHaveLength(0)

    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
    expect(calls.slice(0, 2)).toEqual([['open', true], ['visible', true]])
    expect(calls.slice(2)).toEqual(expect.arrayContaining([['after', true], ['afterVisible', true]]))

    calls.length = 0
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText()).toEqual([])
    expect(getPopups()).toHaveLength(1)
    expect(calls).toEqual([['open', false], ['visible', false], ['after', false], ['afterVisible', false]])
  })

  it('keeps what the child has of its own', async () => {
    const own = vi.fn()
    const state = reactive({ cls: 'own' })
    const wrapper = mountTrigger(() => (
      <Trigger action={['click', 'hover']} popup="popup">
        <button class={state.cls} style="color: red" title="own" onClick={own} onMouseenter={own} />
      </Trigger>
    ))
    const button = wrapper.find('button')
    expect(button.attributes()).toMatchObject({ class: 'own', title: 'own' })
    fire(button, 'click')
    fire(button, 'mouseenter')
    expect(own).toHaveBeenCalledTimes(2)
    await settle()
    expect(shownText()).toEqual(['popup'])

    state.cls = 'next'
    await settle()
    expect(wrapper.find('button').classes()).toEqual(['next'])
    expect(wrapper.find('button').element.style.color).toBe('red')
  })

  it('gives the open state to the child', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger action="click" popup="popup" v-slots={({ open }: any) => <button>{open ? 'open' : 'closed'}</button>} />
    ))
    expect(wrapper.find('button').text()).toBe('closed')
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(wrapper.find('button').text()).toBe('open')
  })

  it('opens and closes by hover with delays', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger action="hover" popup="popup" mouseEnterDelay={0.2} mouseLeaveDelay={0.3}>
        <button />
      </Trigger>
    ))
    const button = wrapper.find('button')
    fire(button, 'mouseenter')
    await settle(150)
    expect(getPopups()).toHaveLength(0)
    await settle(60)
    expect(shownText()).toEqual(['popup'])

    // Into the popup before the delay is over
    fire(button, 'mouseleave')
    await settle(100)
    fire(getPopups()[0], 'mouseenter')
    await settle(1000)
    expect(shownText()).toEqual(['popup'])

    // To something of the trigger
    fire(getPopups()[0], 'mouseleave', { relatedTarget: button.element })
    await settle(1000)
    expect(shownText()).toEqual(['popup'])

    fire(getPopups()[0], 'mouseleave', { relatedTarget: document.body })
    await settle(250)
    expect(shownText()).toEqual(['popup'])
    await settle(100)
    expect(shownText()).toEqual([])
  })

  it('follows other delays and actions', async () => {
    const props = reactive<any>({ action: ['hover'], mouseEnterDelay: 0.5 })
    const wrapper = mountTrigger(() => <Trigger popup="popup" {...props}><button /></Trigger>)
    props.mouseEnterDelay = 0
    await settle()
    fire(wrapper.find('button'), 'mouseenter')
    await settle(0)
    expect(shownText()).toEqual(['popup'])
    fire(wrapper.find('button'), 'mouseleave')
    await settle(200)
    expect(shownText()).toEqual([])

    props.action = ['click']
    await settle()
    fire(wrapper.find('button'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual([])
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
  })

  it('opens by focus and closes by blur', async () => {
    const wrapper = mountTrigger(() => <Trigger action={['focus']} popup="popup"><input /></Trigger>)
    wrapper.find('input').element.dispatchEvent(new FocusEvent('focus'))
    await settle()
    expect(shownText()).toEqual(['popup'])
    wrapper.find('input').element.dispatchEvent(new FocusEvent('blur'))
    await settle()
    expect(shownText()).toEqual([])
  })

  it('opens at the pointer by contextMenu', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger
        action={['contextMenu']}
        popup="popup"
        alignPoint
        popupPlacement="bottom"
        builtinPlacements={{ bottom: { points: ['tl'] } }}
      >
        <button />
      </Trigger>
    ))
    const event = fire(wrapper.find('button'), 'contextmenu', { clientX: 30, clientY: 40 })
    expect(event.defaultPrevented).toBe(true)
    await settle()
    const [popup] = getPopups()
    expect(isShown(popup)).toBe(true)
    expect(popup.style.left).toBe('30px')
    expect(popup.style.top).toBe('40px')
    expect(popup.classList).toContain('vc-trigger-popup-placement-bottom')

    // Moves to the next point although it is open already
    fire(wrapper.find('button'), 'contextmenu', { clientX: 50, clientY: 60 })
    await settle()
    expect(shownText()).toEqual([])
    fire(wrapper.find('button'), 'contextmenu', { clientX: 50, clientY: 60 })
    await settle()
    expect(popup.style.left).toBe('50px')

    window.dispatchEvent(new Event('scroll'))
    await settle()
    expect(shownText()).toEqual([])
  })

  it('takes a touch for a hover', async () => {
    const wrapper = mountTrigger(() => <Trigger action="hover" popup="popup"><button /></Trigger>)
    const button = wrapper.find('button')
    fire(button, 'touchstart')
    await settle()
    expect(shownText()).toEqual(['popup'])
    // Browsers send these after a touch
    fire(button, 'mouseenter')
    fire(button, 'mouseleave')
    await settle(500)
    expect(shownText()).toEqual(['popup'])
    fire(button, 'touchstart')
    await settle()
    expect(shownText()).toEqual([])
  })

  it('has separate actions to show and to hide', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger showAction={['click']} hideAction={['hover']} popup="popup"><button /></Trigger>
    ))
    fire(wrapper.find('button'), 'click')
    await settle()
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
    fire(wrapper.find('button'), 'mouseleave')
    await settle(200)
    expect(shownText()).toEqual([])
  })

  it('is controlled by popupVisible', async () => {
    const onOpenChange = vi.fn()
    const state = reactive<any>({ open: false })
    const wrapper = mountTrigger(() => (
      <Trigger action={['click']} popup="popup" popupVisible={state.open} onOpenChange={onOpenChange}><button /></Trigger>
    ))
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(shownText()).toEqual([])
    state.open = true
    await settle()
    expect(shownText()).toEqual(['popup'])
    // Keeps its last state once released
    state.open = undefined
    await settle()
    expect(shownText()).toEqual(['popup'])
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText()).toEqual([])
  })

  it('starts with defaultPopupVisible', async () => {
    mountTrigger(() => <Trigger defaultPopupVisible popup="popup"><button /></Trigger>)
    await settle()
    expect(shownText()).toEqual(['popup'])
  })
})

describe('click outside', () => {
  const outside = () => fire(document.body, 'mousedown')

  it('closes, but not by clicks on the popup', async () => {
    const onPopupClick = vi.fn()
    mountTrigger(() => (
      <Trigger action={['click']} defaultPopupVisible popup={<i />} onPopupClick={onPopupClick}><button /></Trigger>
    ))
    await settle()
    const inner = document.querySelector('i')!
    fire(inner, 'pointerdown')
    fire(inner, 'mousedown')
    fire(inner, 'click')
    await settle()
    expect(isShown(getPopups()[0])).toBe(true)
    expect(onPopupClick).toHaveBeenCalledTimes(1)

    fire(document.body, 'pointerdown')
    outside()
    await settle()
    expect(isShown(getPopups()[0])).toBe(false)
  })

  it('takes a click on a nested popup as one on its own', async () => {
    mountTrigger(() => (
      <Trigger
        action={['click']}
        defaultPopupVisible
        popup={(
          <Trigger action={['click']} defaultPopupVisible popup={<b />}>
            <i />
          </Trigger>
        )}
      >
        <button />
      </Trigger>
    ))
    await settle()
    const [outer, inner] = getPopups()
    expect(inner.querySelector('b')).toBeTruthy()

    fire(document.querySelector('b')!, 'mousedown')
    await settle()
    expect([outer, inner].map(isShown)).toEqual([true, true])

    // In the outer one, which is outside of the inner one
    fire(outer, 'mousedown')
    await settle()
    expect([outer, inner].map(isShown)).toEqual([true, false])

    outside()
    await settle()
    expect([outer, inner].map(isShown)).toEqual([false, false])
  })

  it('closes nested ones together, although Vue renders between two listeners', async () => {
    // It does for an event by the user, but not for one by a script
    const listeners: any[] = []
    const add = window.addEventListener
    const remove = window.removeEventListener
    vi.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: any, options?: any) => {
      if (type === 'mousedown')
        listeners.push(listener)
      add.call(window, type, listener, options)
    })
    vi.spyOn(window, 'removeEventListener').mockImplementation((type: string, listener: any, options?: any) => {
      if (type === 'mousedown')
        listeners.splice(listeners.indexOf(listener), 1)
      remove.call(window, type, listener, options)
    })
    const state = reactive({ outer: false, inner: false })
    mountTrigger(() => (
      <Trigger
        action={['click']}
        popupVisible={state.outer}
        onOpenChange={(open: boolean) => state.outer = open}
        popup={() => (
          <Trigger action={['click']} popupVisible={state.inner} onOpenChange={(open: boolean) => state.inner = open} popup={<b />}>
            <i />
          </Trigger>
        )}
      >
        <button />
      </Trigger>
    ))
    fire(document.querySelector('button')!, 'click')
    await settle()
    fire(document.querySelector('i')!, 'click')
    await settle()
    expect(state).toEqual({ outer: true, inner: true })

    const event = new MouseEvent('mousedown')
    Object.defineProperty(event, 'target', { value: document.body })
    for (const listener of [...listeners]) {
      if (listeners.includes(listener))
        listener(event)
      await nextTick()
    }
    expect(state).toEqual({ outer: false, inner: false })
  })

  it('needs maskClosable while there is a mask', async () => {
    const state = reactive({ maskClosable: false })
    mountTrigger(() => (
      <Trigger action={['click']} defaultPopupVisible mask maskClosable={state.maskClosable} popup="popup"><button /></Trigger>
    ))
    await settle()
    const mask = document.querySelector('.vc-trigger-popup-mask')!
    expect(mask).toBeTruthy()
    fire(mask, 'mousedown')
    await settle()
    expect(shownText()).toEqual(['popup'])

    state.maskClosable = true
    await settle()
    fire(mask, 'mousedown')
    await settle()
    expect(shownText()).toEqual([])
    expect(document.querySelector('.vc-trigger-popup-mask')).toBeNull()
  })

  it('knows a click in its shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'))
    const root = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'))
    const wrapper = mountTrigger(() => (
      <Trigger action={['click']} getPopupContainer={() => root} popup={<i />}><button /></Trigger>
    ), { attachTo: root })
    fire(wrapper.find('button'), 'click')
    await settle()
    const popup = root.querySelector<HTMLElement>('.vc-trigger-popup')!
    expect(isShown(popup)).toBe(true)
    fire(root.querySelector('i')!, 'mousedown')
    await settle()
    expect(isShown(popup)).toBe(true)
    fire(document.body, 'mousedown')
    await settle()
    expect(isShown(popup)).toBe(false)
  })

  it('closes by Escape', async () => {
    mountTrigger(() => <Trigger action={['click']} defaultPopupVisible popup="popup"><button /></Trigger>)
    await settle()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await settle()
    expect(shownText()).toEqual([])
  })
})

describe('nested triggers', () => {
  const inner = (
    <Trigger action={['hover']} mouseEnterDelay={0} popup={<b class="inner-popup" />}>
      <i class="inner" />
    </Trigger>
  )

  it('closes both when the pointer leaves the nested popup', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger action={['hover']} mouseEnterDelay={0} popup={inner}><button /></Trigger>
    ))
    fire(wrapper.find('button'), 'mouseenter')
    await settle()
    fire(wrapper.find('button'), 'mouseleave')
    fire(getPopups()[0], 'mouseenter')
    fire(document.querySelector('.inner')!, 'mouseenter')
    await settle(500)
    const [outerPopup, innerPopup] = getPopups()
    expect([outerPopup, innerPopup].map(isShown)).toEqual([true, true])

    // The outer popup is left for the nested one, which is a part of it
    fire(document.querySelector('.inner')!, 'mouseleave')
    fire(outerPopup, 'mouseleave', { relatedTarget: innerPopup })
    fire(innerPopup, 'mouseenter')
    await settle(500)
    expect([outerPopup, innerPopup].map(isShown)).toEqual([true, true])

    fire(innerPopup, 'mouseleave', { relatedTarget: document.body })
    await settle(500)
    expect([outerPopup, innerPopup].map(isShown)).toEqual([false, false])
  })

  it('shares one target', async () => {
    const wrapper = mountTrigger(() => (
      <Trigger action={['hover']} mouseEnterDelay={0} popup="tip">
        <Trigger action={['click']} popup="menu">
          <button />
        </Trigger>
      </Trigger>
    ))
    fire(wrapper.find('button'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['tip'])
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(shownText().sort()).toEqual(['menu', 'tip'])
    fire(wrapper.find('button'), 'mouseleave')
    await settle(200)
    expect(shownText()).toEqual(['menu'])
  })

  it('calls its own listeners as well as the ones from outside', async () => {
    const calls: string[] = []
    const Wrapped = defineComponent({
      setup: (_, { attrs }) => () => h(Trigger as any, { action: ['click'], popup: 'popup', ...attrs }, () => h('button', { onClick: () => calls.push('child') })),
    })
    const wrapper = mountTrigger(() => h(Wrapped, { onClick: [() => calls.push('outside'), () => calls.push('further')] }))
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(calls).toEqual(['child', 'outside', 'further'])
    expect(shownText()).toEqual(['popup'])
  })
})
