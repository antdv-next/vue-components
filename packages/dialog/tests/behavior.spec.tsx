import { resetWarned } from '@v-c/util/dist/warning'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onMounted, onUnmounted, reactive, shallowReactive, shallowRef } from 'vue'
import Dialog from '../src'

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!

/** Without the stub, so that a motion runs. Its length is 0 in jsdom. */
function mountDialog(props: Record<string, any>, content?: () => any) {
  const state = shallowReactive<Record<string, any>>({ visible: true, ...props })
  const wrapper = mount(() => <Dialog {...state}>{content?.()}</Dialog>, {
    attachTo: document.body,
    global: { stubs: { transition: false } },
  })
  return { state, wrapper }
}

async function flush() {
  for (let i = 0; i < 4; i++) {
    await nextTick()
    vi.runAllTimers()
  }
  // Vue ignores a bubbling event of the very moment the listener was added
  vi.advanceTimersByTime(1)
}

function press(el: Element, type: string) {
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }))
}

function esc() {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  window.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})
// Runs before the one above
enableAutoUnmount(afterEach)

describe('dialog behavior', () => {
  it('renders into the container, by default next to the app', async () => {
    const { wrapper } = mountDialog({}, () => 'content')
    await flush()
    expect($('.vc-dialog-root')).not.toBeNull()
    expect(wrapper.element.parentElement!.contains($('.vc-dialog-root'))).toBe(false)
    wrapper.unmount()
    await flush()
    expect($('.vc-dialog-root')).toBeNull()

    const holder = document.body.appendChild(document.createElement('div'))
    holder.id = 'holder'
    mountDialog({ getContainer: '#holder' }, () => 'content')
    await flush()
    expect(holder.querySelector('.vc-dialog-body')!.textContent).toBe('content')
  })

  it('renders nothing before the first opening, and hides afterwards', async () => {
    const { state } = mountDialog({ visible: false, transitionName: 'zoom' }, () => <input class="field" />)
    await flush()
    expect($('.vc-dialog-root')).toBeNull()
    state.visible = true
    await flush()
    const field = $('.field')
    expect($('.vc-dialog-wrap').style.display).toBe('')
    expect($('.vc-dialog').style.display).toBe('')
    state.visible = false
    await flush()
    expect($('.vc-dialog-wrap').style.display).toBe('none')
    expect($('.vc-dialog').style.display).toBe('none')
    expect($('.vc-dialog-mask')).toBeNull()
    state.visible = true
    await flush()
    expect($('.field')).toBe(field)
    expect($('.vc-dialog-wrap').style.display).toBe('')
    expect($('.vc-dialog').style.display).toBe('')
  })

  it.each([undefined, 'zoom'])('unmounts the content with destroyOnHidden (motion: %s)', async (transitionName) => {
    const calls: string[] = []
    const Child = defineComponent(() => {
      onMounted(() => calls.push('mounted'))
      onUnmounted(() => calls.push('unmounted'))
      return () => <i class="child" />
    })
    const { state } = mountDialog({ destroyOnHidden: true, transitionName, afterClose: () => calls.push('afterClose') }, () => <Child />)
    await flush()
    expect(calls).toEqual(['mounted'])
    state.visible = false
    await flush()
    expect($('.vc-dialog-root')).toBeNull()
    expect(calls.sort()).toEqual(['afterClose', 'mounted', 'unmounted'])
    state.visible = true
    await flush()
    expect($('.child')).not.toBeNull()
    expect(calls.filter(call => call === 'mounted')).toHaveLength(2)
  })

  it('renders hidden with forceRender, which wins over destroyOnHidden', async () => {
    const onMountedChild = vi.fn()
    const Child = defineComponent(() => {
      onMounted(onMountedChild)
      return () => <i class="child" />
    })
    const afterClose = vi.fn()
    const { state } = mountDialog({ visible: false, forceRender: true, destroyOnHidden: true, transitionName: 'zoom', afterClose }, () => <Child />)
    await flush()
    expect($('.child')).not.toBeNull()
    expect($('.vc-dialog-wrap').style.display).toBe('none')
    expect($('.vc-dialog').style.display).toBe('none')
    expect(afterClose).not.toHaveBeenCalled()
    state.visible = true
    await flush()
    expect($('.vc-dialog-wrap').style.display).toBe('')
    expect($('.vc-dialog').style.display).toBe('')
    state.visible = false
    await flush()
    expect($('.child')).not.toBeNull()
    expect(afterClose).toHaveBeenCalledTimes(1)
    expect(onMountedChild).toHaveBeenCalledTimes(1)
  })

  it('runs no motion for what is rendered hidden', async () => {
    const afterOpenChange = vi.fn()
    const { state } = mountDialog({ visible: false, forceRender: true, transitionName: 'zoom', afterOpenChange })
    expect($('.vc-dialog').className).toBe('vc-dialog')
    await flush()
    expect(afterOpenChange).not.toHaveBeenCalled()
    state.visible = true
    await flush()
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('reports an opening once', async () => {
    const afterOpenChange = vi.fn()
    mountDialog({ transitionName: 'zoom', afterOpenChange })
    await flush()
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('reports the end of a motion', async () => {
    const calls: any[] = []
    const { state } = mountDialog({
      transitionName: 'zoom',
      afterOpenChange: (open: boolean) => calls.push(open),
      afterClose: () => calls.push('afterClose'),
    })
    expect($('.vc-dialog').className).toContain('zoom-enter')
    expect($('.vc-dialog').className).toContain('zoom-appear')
    await flush()
    expect($('.vc-dialog').className).toBe('vc-dialog')
    expect(calls.at(-1)).toBe(true)
    calls.length = 0
    state.visible = false
    await nextTick()
    expect($('.vc-dialog').className).toContain('zoom-leave')
    // It stays until the motion is over
    expect($('.vc-dialog-wrap').style.display).toBe('')
    expect(calls).toEqual([])
    await flush()
    expect(calls).toEqual(['afterClose', false])
  })

  it.each([
    [{ animation: 'fade', maskAnimation: 'slide' }, 'vc-dialog-fade', 'vc-dialog-slide'],
    [{ transitionName: 'a', animation: 'fade', maskTransitionName: 'b', maskAnimation: 'slide' }, 'a', 'b'],
  ])('names the motions with %o', async (props, name, maskName) => {
    mountDialog(props)
    expect($('.vc-dialog').classList).toContain(`${name}-enter`)
    expect($('.vc-dialog-mask').classList).toContain(`${maskName}-enter`)
    await flush()
  })

  it.each([false, true])('opens with the motion that is set along with it, destroyOnHidden: %s', async (destroyOnHidden) => {
    const { state } = mountDialog({ destroyOnHidden, transitionName: 'a', maskTransitionName: 'b' })
    await flush()
    state.visible = false
    await flush()
    state.transitionName = 'c'
    state.maskTransitionName = 'd'
    state.visible = true
    await nextTick()
    expect($('.vc-dialog').classList).toContain('c-enter')
    expect($('.vc-dialog').classList).not.toContain('a-enter')
    expect($('.vc-dialog-mask').classList).toContain('d-enter')
    expect($('.vc-dialog-mask').classList).not.toContain('b-enter')
    await flush()
    state.transitionName = 'e'
    state.maskTransitionName = 'f'
    state.visible = false
    await nextTick()
    // Vapor removes the panel before it updates the motion, see `rendered` in `Content`
    if (!((Dialog as any).__vapor && destroyOnHidden))
      expect($('.vc-dialog').classList).toContain('e-leave')
    expect($('.vc-dialog-mask').classList).toContain('f-leave')
    await flush()
    expect($('.vc-dialog-mask')).toBeNull()
  })

  it('keeps the content when destroyOnHidden is set along with opening', async () => {
    const onMountedChild = vi.fn()
    const Child = defineComponent(() => {
      onMounted(onMountedChild)
      return () => <i class="child" />
    })
    const { state } = mountDialog({ visible: false, forceRender: true, transitionName: 'a' }, () => <Child />)
    await flush()
    const child = $('.child')
    expect(child).not.toBeNull()
    state.forceRender = false
    state.destroyOnHidden = true
    state.visible = true
    await flush()
    expect($('.child')).toBe(child)
    expect(onMountedChild).toHaveBeenCalledTimes(1)
  })

  it('keeps the content when destroyOnHidden is removed along with closing', async () => {
    const onUnmountedChild = vi.fn()
    const Child = defineComponent(() => {
      onUnmounted(onUnmountedChild)
      return () => <i class="child" />
    })
    const { state } = mountDialog({ destroyOnHidden: true, transitionName: 'a' }, () => <Child />)
    await flush()
    const child = $('.child')
    state.destroyOnHidden = false
    state.visible = false
    await flush()
    expect($('.child')).toBe(child)
    expect($('.vc-dialog-wrap').style.display).toBe('none')
    expect(onUnmountedChild).not.toHaveBeenCalled()
  })

  it('goes away when destroyOnHidden is set along with closing', async () => {
    const afterClose = vi.fn()
    const { state } = mountDialog({ transitionName: 'a', afterClose })
    await flush()
    state.destroyOnHidden = true
    state.visible = false
    await flush()
    expect(afterClose).toHaveBeenCalledTimes(1)
    expect($('.vc-dialog-root')).toBeNull()
  })

  it('does not render the content of a closing dialog again with destroyOnHidden', async () => {
    const record = shallowRef<{ name: string } | null>({ name: 'a' })
    const titles: any[] = []
    const Title = defineComponent({
      props: ['name'],
      setup: props => () => {
        titles.push(props.name)
        return props.name
      },
    })
    const { state } = mountDialog({ destroyOnHidden: true, transitionName: 'a' }, () => <Title name={record.value?.name} />)
    await flush()
    titles.length = 0
    state.visible = false
    state.title = 'later'
    record.value = null
    await nextTick()
    expect($('.vc-dialog').textContent).toBe('a')
    expect(titles).toEqual([])
    await flush()
    expect($('.vc-dialog')).toBeNull()
  })

  it('opens from where the mouse is', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 50, width: 10, height: 10 } as DOMRect)
    const { state } = mountDialog({ visible: false, transitionName: 'zoom', mousePosition: { x: 130, y: 90 }, style: { color: 'red' } })
    state.visible = true
    await flush()
    expect($('.vc-dialog').style.transformOrigin).toBe('30px 40px')
    expect($('.vc-dialog').style.color).toBe('red')
    // It is taken when the dialog opens
    state.mousePosition = { x: 101, y: 51 }
    await flush()
    expect($('.vc-dialog').style.transformOrigin).toBe('30px 40px')
    state.visible = false
    await flush()
    state.visible = true
    await flush()
    expect($('.vc-dialog').style.transformOrigin).toBe('1px 1px')
    state.visible = false
    state.mousePosition = null
    await flush()
    state.visible = true
    await flush()
    expect($('.vc-dialog').style.transformOrigin).toBe('')
  })

  it('closes by a press on the wrapper that started there', async () => {
    const onClose = vi.fn()
    const { state } = mountDialog({ onClose }, () => <i class="child" />)
    await flush()
    const wrap = $('.vc-dialog-wrap')
    press($('.child'), 'mousedown')
    press(wrap, 'click')
    expect(onClose).not.toHaveBeenCalled()
    press(wrap, 'mousedown')
    press($('.child'), 'click')
    expect(onClose).not.toHaveBeenCalled()
    press(wrap, 'click')
    expect(onClose).toHaveBeenCalledTimes(1)
    state.maskClosable = false
    await flush()
    press(wrap, 'mousedown')
    press(wrap, 'click')
    expect(onClose).toHaveBeenCalledTimes(1)
    state.maskClosable = true
    await flush()
    press(wrap, 'click')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('keeps the listeners of wrapProps', async () => {
    const onClick = vi.fn()
    const onMousedown = vi.fn()
    const onClose = vi.fn()
    mountDialog({ onClose, wrapProps: { onClick, onMousedown, style: { top: '1px' } } })
    await flush()
    press($('.vc-dialog-wrap'), 'mousedown')
    press($('.vc-dialog-wrap'), 'click')
    expect([onClick, onMousedown, onClose].map(fn => fn.mock.calls.length)).toEqual([1, 1, 1])
    expect($('.vc-dialog-wrap').style.top).toBe('1px')
  })

  it('closes by the button and by Escape', async () => {
    const onClose = vi.fn()
    const { state } = mountDialog({ onClose })
    await flush()
    $('.vc-dialog-close').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    const event = esc()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(onClose.mock.calls[1][0]).toBe(event)
    state.keyboard = false
    await flush()
    esc()
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('closes only the top one of nested dialogs by Escape', async () => {
    const state = reactive({ outer: true, inner: true })
    mount(() => (
      <Dialog visible={state.outer} wrapClassName="outer" onClose={() => state.outer = false}>
        <Dialog visible={state.inner} wrapClassName="inner" onClose={() => state.inner = false}>inner</Dialog>
      </Dialog>
    ), { attachTo: document.body, global: { stubs: { transition: false } } })
    await flush()
    esc()
    await flush()
    expect(state).toEqual({ outer: true, inner: false })
    expect($('.inner').style.display).toBe('none')
    esc()
    await flush()
    expect(state).toEqual({ outer: false, inner: false })
    expect($('.outer').style.display).toBe('none')
  })

  it('gives the panel element to panelRef, and null when it is gone', async () => {
    const panelRef = vi.fn()
    const { wrapper } = mountDialog({ panelRef })
    await flush()
    expect(panelRef).toHaveBeenCalledWith($('.vc-dialog'))
    wrapper.unmount()
    expect(panelRef).toHaveBeenLastCalledWith(null)
  })

  describe('focus', () => {
    let trigger: HTMLButtonElement

    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 10, height: 10 } as DOMRect)
      trigger = document.body.appendChild(document.createElement('button'))
      trigger.focus()
    })

    it.each([undefined, 'zoom'])('returns to where it was (motion: %s)', async (transitionName) => {
      const { state } = mountDialog({ visible: false, transitionName }, () => <input class="field" />)
      await flush()
      state.visible = true
      await flush()
      $('.field').focus()
      state.visible = false
      await flush()
      expect(document.activeElement).toBe(trigger)
    })

    it.each([{ focusTriggerAfterClose: false }, { mask: false }])('does not return with %o', async (props) => {
      const { state } = mountDialog({ visible: false, ...props }, () => <input class="field" />)
      await flush()
      state.visible = true
      await flush()
      $('.field').focus()
      state.visible = false
      await flush()
      expect(document.activeElement).not.toBe(trigger)
    })

    it('stays in the dialog while the wrapper is fixed', async () => {
      const { state } = mountDialog({ wrapStyle: { position: 'fixed' }, closable: false }, () => <input class="field" />)
      vi.spyOn(console, 'error').mockImplementation(() => {})
      await flush()
      expect(document.activeElement).toBe($('.field'))
      trigger.focus()
      expect(document.activeElement).toBe($('.field'))
      state.focusTrap = false
      await flush()
      trigger.focus()
      expect(document.activeElement).toBe(trigger)
    })

    it('is not locked if the wrapper is not fixed', async () => {
      mountDialog({}, () => <input class="field" />)
      await flush()
      trigger.focus()
      expect(document.activeElement).toBe(trigger)
    })
  })

  it('warns about deprecated props', async () => {
    resetWarned()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mountDialog({ wrapStyle: {}, bodyStyle: {}, maskStyle: {}, wrapClassName: 'a', getContainer: false })
    await flush()
    const messages = error.mock.calls.map(([message]) => String(message))
    for (const name of ['wrapStyle', 'bodyStyle', 'maskStyle', 'wrapClassName']) {
      expect(messages.some(message => message.includes(`${name} is deprecated`))).toBe(true)
    }
  })
})
