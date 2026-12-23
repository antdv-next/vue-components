import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onMounted, onUnmounted, ref, shallowReactive } from 'vue'
import Drawer from '../src'

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!

const motionProps = {
  maskMotion: { appear: true, name: 'mask-motion' },
  motion: (placement: any) => ({ appear: true, name: `panel-motion-${placement}` }),
}

/** Without the stub, so that a motion runs. Its length is 0 in jsdom. */
function mountDrawer(props: Record<string, any> = {}, content?: () => any) {
  const state = shallowReactive<Record<string, any>>({ open: true, ...props })
  const wrapper = mount(() => <Drawer {...state}>{content?.()}</Drawer>, {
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

function esc() {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
  window.dispatchEvent(event)
  return event
}

const display = () => $('.vc-drawer-content-wrapper').style.display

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

describe('drawer behavior', () => {
  it('renders into the container, by default next to the app', async () => {
    const { wrapper } = mountDrawer({}, () => 'content')
    await flush()
    expect($('.vc-drawer')).not.toBeNull()
    expect(wrapper.element.parentElement!.contains($('.vc-drawer'))).toBe(false)
    wrapper.unmount()
    await flush()
    expect($('.vc-drawer')).toBeNull()

    const holder = document.body.appendChild(document.createElement('div'))
    holder.id = 'holder'
    mountDrawer({ getContainer: '#holder' }, () => 'content')
    await flush()
    expect(holder.querySelector('.vc-drawer-section')!.textContent).toBe('content')
    expect(holder.querySelector('.vc-drawer-inline')).toBeNull()
  })

  it.each([false, null])('stays in place with getContainer %s only if it is false', async (getContainer) => {
    const { wrapper } = mountDrawer({ getContainer })
    await flush()
    const inline = getContainer === false
    expect(wrapper.element.parentElement!.contains($('.vc-drawer'))).toBe(inline)
    expect($('.vc-drawer').classList.contains('vc-drawer-inline')).toBe(inline)
  })

  it('renders nothing before the first opening, and hides afterwards', async () => {
    const { state } = mountDrawer({ open: false, ...motionProps }, () => <input class="field" />)
    await flush()
    expect($('.vc-drawer')).toBeNull()
    state.open = true
    await flush()
    const field = $('.field')
    expect(display()).toBe('')
    expect($('.vc-drawer').classList).toContain('vc-drawer-open')
    state.open = false
    await flush()
    expect(display()).toBe('none')
    expect($('.vc-drawer-mask').style.display).toBe('none')
    expect($('.vc-drawer').classList).not.toContain('vc-drawer-open')
    state.open = true
    await flush()
    expect($('.field')).toBe(field)
    expect(display()).toBe('')
    expect($('.vc-drawer-mask').style.display).toBe('')
  })

  it('unmounts the content with destroyOnHidden once the motion is over', async () => {
    const calls: string[] = []
    const Child = defineComponent(() => {
      onMounted(() => calls.push('mounted'))
      onUnmounted(() => calls.push('unmounted'))
      return () => <i class="child" />
    })
    const { state } = mountDrawer({ destroyOnHidden: true, ...motionProps, afterOpenChange: (open: boolean) => calls.push(String(open)) }, () => <Child />)
    await flush()
    calls.length = 0
    state.open = false
    await nextTick()
    expect($('.child')).not.toBeNull()
    expect($('.vc-drawer-content-wrapper').className).toContain('panel-motion-right-leave')
    expect(calls).toEqual([])
    await flush()
    expect($('.vc-drawer')).toBeNull()
    expect(calls).toEqual(['false', 'unmounted'])
    state.open = true
    await flush()
    expect($('.child')).not.toBeNull()
  })

  it('renders hidden with forceRender, which wins over destroyOnHidden', async () => {
    const onMountedChild = vi.fn()
    const Child = defineComponent(() => {
      onMounted(onMountedChild)
      return () => <i class="child" />
    })
    const { state } = mountDrawer({ open: false, forceRender: true, destroyOnHidden: true, ...motionProps }, () => <Child />)
    await flush()
    expect($('.child')).not.toBeNull()
    expect(display()).toBe('none')
    state.open = true
    await flush()
    expect(display()).toBe('')
    state.open = false
    await flush()
    expect($('.child')).not.toBeNull()
    expect(display()).toBe('none')
    expect(onMountedChild).toHaveBeenCalledTimes(1)
  })

  it('runs no motion for what is rendered hidden', async () => {
    const afterOpenChange = vi.fn()
    const { state } = mountDrawer({ open: false, forceRender: true, ...motionProps, afterOpenChange })
    expect($('.vc-drawer-content-wrapper').className).toBe('vc-drawer-content-wrapper')
    expect($('.vc-drawer-mask').className).toBe('vc-drawer-mask')
    await flush()
    expect(afterOpenChange).not.toHaveBeenCalled()
    state.open = true
    await flush()
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('reports an opening once', async () => {
    const afterOpenChange = vi.fn()
    mountDrawer({ ...motionProps, afterOpenChange })
    await flush()
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('takes the motion of the placement, with its hooks', async () => {
    const calls: string[] = []
    const { state } = mountDrawer({
      placement: 'left',
      maskMotion: motionProps.maskMotion,
      motion: (placement: string) => ({
        name: `motion-${placement}`,
        onAfterEnter: () => calls.push('enter'),
        onAfterLeave: () => calls.push('leave'),
      }),
      afterOpenChange: (open: boolean) => calls.push(String(open)),
    })
    const wrapper = $('.vc-drawer-content-wrapper')
    expect(wrapper.classList).toContain('motion-left-enter')
    expect($('.vc-drawer-mask').classList).toContain('mask-motion-enter')
    await flush()
    expect(wrapper.className).toBe('vc-drawer-content-wrapper')
    expect(calls.slice(-2)).toEqual(['enter', 'true'])
    calls.length = 0
    state.placement = 'bottom'
    await flush()
    state.open = false
    await nextTick()
    expect(wrapper.classList).toContain('motion-bottom-leave')
    await flush()
    expect(calls).toEqual(['leave', 'false'])
  })

  it('opens with the motion that is set along with it', async () => {
    const { state } = mountDrawer({ open: false, forceRender: true, placement: 'right', ...motionProps })
    await flush()
    state.placement = 'left'
    state.maskMotion = { name: 'other' }
    state.open = true
    await nextTick()
    expect($('.vc-drawer-content-wrapper').classList).toContain('panel-motion-left-enter')
    expect($('.vc-drawer-content-wrapper').className).not.toContain('panel-motion-right')
    expect($('.vc-drawer-mask').classList).toContain('other-enter')
    await flush()
    state.placement = 'top'
    state.open = false
    await nextTick()
    expect($('.vc-drawer-content-wrapper').classList).toContain('panel-motion-top-leave')
    await flush()
    expect(display()).toBe('none')
  })

  it('accepts a motion that is no function', async () => {
    mountDrawer({ motion: { name: 'plain' } })
    expect($('.vc-drawer-content-wrapper').classList).toContain('plain-enter')
    await flush()
  })

  it('closes by the mask, unless maskClosable is false', async () => {
    const onClose = vi.fn()
    const { state } = mountDrawer({ onClose })
    await flush()
    $('.vc-drawer-mask').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    $('.vc-drawer-section').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    state.maskClosable = false
    await flush()
    $('.vc-drawer-mask').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    state.maskClosable = true
    state.open = false
    await nextTick()
    $('.vc-drawer-mask').click()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes by Escape, unless keyboard is false', async () => {
    const onClose = vi.fn()
    const { state } = mountDrawer({ onClose })
    await flush()
    const event = esc()
    expect(onClose.mock.calls).toEqual([[event]])
    state.keyboard = false
    await flush()
    esc()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('locks the scroll of the page while it is open with a mask', async () => {
    const isLocked = () => Array.from(document.querySelectorAll('style')).some(node => node.innerHTML.includes('overflow-y: hidden'))
    const { state } = mountDrawer({ ...motionProps })
    await flush()
    expect(isLocked()).toBe(true)
    state.mask = false
    await flush()
    expect(isLocked()).toBe(false)
    state.mask = true
    await flush()
    expect(isLocked()).toBe(true)
    state.open = false
    await flush()
    expect(isLocked()).toBe(false)
  })

  it('exposes the panel, and gives it to panelRef', async () => {
    const exposed = ref<any>()
    const panelRef = ref<any>()
    const onPanel = vi.fn()
    const kind = ref('function')
    const wrapper = mount({
      // `panelRef` as a prop, not unwrapped by a template
      render: () => <Drawer ref={exposed} open panelRef={kind.value === 'function' ? onPanel : panelRef} />,
    }, { attachTo: document.body, global: { stubs: { transition: false } } })
    await flush()
    const section = $('.vc-drawer-section')
    expect(section).not.toBeNull()
    expect(onPanel).toHaveBeenCalledWith(section)
    expect(exposed.value.panel).toBe(section)
    expect(exposed.value.popupRef.panelRef).toBe($('.vc-drawer'))
    wrapper.unmount()
    expect(onPanel).toHaveBeenLastCalledWith(null)

    kind.value = 'ref'
    mount(() => <Drawer open panelRef={panelRef} />, { attachTo: document.body, global: { stubs: { transition: false } } })
    await flush()
    expect(panelRef.value).toBe($('.vc-drawer-section'))
  })

  describe('push', () => {
    const transform = (name: string) => $(`.${name} > .vc-drawer-content-wrapper`).style.transform

    function mountNested(props: Record<string, any> = {}, innerProps: Record<string, any> = {}) {
      const state = shallowReactive({ outer: true, inner: false, innermost: false, showInner: true, props })
      mount(() => (
        <Drawer open={state.outer} rootClassName="outer" {...state.props}>
          {state.showInner && (
            <Drawer open={state.inner} rootClassName="inner" {...innerProps}>
              <Drawer open={state.innermost} rootClassName="innermost" />
            </Drawer>
          )}
        </Drawer>
      ), { attachTo: document.body, global: { stubs: { transition: false } } })
      return state
    }

    it('moves the outer drawer while an inner one is open', async () => {
      const state = mountNested()
      await flush()
      expect(transform('outer')).toBe('')
      state.inner = true
      await flush()
      expect(transform('outer')).toBe('translateX(-180px)')
      state.innermost = true
      await flush()
      expect(transform('inner')).toBe('translateX(-180px)')
      state.inner = false
      await flush()
      expect(transform('outer')).toBe('')
      state.inner = true
      await flush()
      expect(transform('outer')).toBe('translateX(-180px)')
      state.showInner = false
      await flush()
      expect(transform('outer')).toBe('')
    })

    it.each([
      [{ placement: 'left' }, 'translateX(180px)'],
      [{ placement: 'top' }, 'translateY(180px)'],
      [{ placement: 'bottom' }, 'translateY(-180px)'],
      [{ push: { distance: 60 } }, 'translateX(-60px)'],
      [{ push: { distance: '70' } }, 'translateX(-70px)'],
      [{ push: true }, 'translateX(-180px)'],
      [{ push: false }, ''],
    ])('by the distance and direction of %o', async (props, expected) => {
      const state = mountNested(props)
      state.inner = true
      await flush()
      expect(transform('outer')).toBe(expected)
      state.props = {}
      await flush()
      expect(transform('outer')).toBe('translateX(-180px)')
    })

    it('hands the distance down', async () => {
      const state = mountNested({ push: { distance: 50 } })
      await flush()
      state.inner = true
      state.innermost = true
      await flush()
      expect(transform('outer')).toBe('translateX(-50px)')
      expect(transform('inner')).toBe('translateX(-50px)')
    })
  })

  describe('resizable', () => {
    function drag(from: number, to: number[], vertical = false) {
      const at = (value: number) => vertical ? { clientY: value } : { clientX: value }
      $('.vc-drawer-resizable-dragger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, ...at(from) }))
      return nextTick().then(async () => {
        for (const value of to) {
          document.dispatchEvent(new MouseEvent('mousemove', at(value)))
          await nextTick()
        }
      })
    }

    it.each([
      ['left', 'width', 120],
      ['right', 'width', 80],
      ['top', 'height', 120],
      ['bottom', 'height', 80],
    ] as const)('changes the size of placement %s', async (placement, dimension, expected) => {
      const onResize = vi.fn()
      const onResizeStart = vi.fn()
      const onResizeEnd = vi.fn()
      mountDrawer({ placement, defaultSize: 100, resizable: { onResize, onResizeStart, onResizeEnd } })
      await flush()
      const wrapper = $('.vc-drawer-content-wrapper')
      const vertical = dimension === 'height'
      expect($('.vc-drawer-resizable-dragger').className).toBe(
        `vc-drawer-resizable-dragger vc-drawer-resizable-dragger-${placement} vc-drawer-resizable-dragger-${vertical ? 'vertical' : 'horizontal'}`,
      )
      await drag(10, [30], vertical)
      expect(wrapper.style[dimension]).toBe(`${expected}px`)
      expect(wrapper.classList).toContain('vc-drawer-content-wrapper-dragging')
      expect($('.vc-drawer-resizable-dragger').classList).toContain('vc-drawer-resizable-dragger-dragging')
      expect(onResizeStart.mock.calls).toEqual([[100]])
      expect(onResize.mock.calls).toEqual([[expected]])
      wrapper.getBoundingClientRect = () => ({ width: 1, height: 2 } as DOMRect)
      document.dispatchEvent(new MouseEvent('mouseup'))
      await nextTick()
      expect(onResizeEnd.mock.calls).toEqual([[vertical ? 2 : 1]])
      expect(wrapper.classList).not.toContain('vc-drawer-content-wrapper-dragging')
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 50 }))
      expect(onResize).toHaveBeenCalledTimes(1)
    })

    it('stays between 0 and maxSize', async () => {
      const onResize = vi.fn()
      mountDrawer({ placement: 'left', defaultSize: 100, maxSize: 150, resizable: { onResize } })
      await flush()
      await drag(100, [500, -500])
      expect(onResize.mock.calls).toEqual([[150], [0]])
      document.dispatchEvent(new MouseEvent('mouseup'))
      await nextTick()
    })

    it('only reports the size if that is controlled', async () => {
      const onResize = vi.fn()
      const { state } = mountDrawer({ placement: 'left', size: 100, resizable: { onResize } })
      await flush()
      await drag(0, [20])
      expect(onResize.mock.calls).toEqual([[120]])
      expect($('.vc-drawer-content-wrapper').style.width).toBe('100px')
      state.size = 120
      await flush()
      expect($('.vc-drawer-content-wrapper').style.width).toBe('120px')
      document.dispatchEvent(new MouseEvent('mouseup'))
      await nextTick()
    })

    it('starts from the element without a size in pixels', async () => {
      const onResizeStart = vi.fn()
      mountDrawer({ placement: 'left', size: '50%', resizable: { onResizeStart } })
      await flush()
      $('.vc-drawer-content-wrapper').getBoundingClientRect = () => ({ width: 444 } as DOMRect)
      await drag(0, [])
      expect(onResizeStart.mock.calls).toEqual([[444]])
      document.dispatchEvent(new MouseEvent('mouseup'))
      await nextTick()
    })
  })

  describe('focus', () => {
    let trigger: HTMLButtonElement

    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 10, height: 10 } as DOMRect)
      trigger = document.body.appendChild(document.createElement('button'))
      trigger.focus()
    })

    it('goes to the drawer when it opens, unless autoFocus is false', async () => {
      const { state } = mountDrawer({ open: false, focusTrap: false }, () => <input class="field" />)
      state.open = true
      await flush()
      expect(document.activeElement).toBe($('.vc-drawer'))
      state.open = false
      state.autoFocus = false
      await flush()
      trigger.focus()
      state.open = true
      await flush()
      expect(document.activeElement).toBe(trigger)
    })

    it.each([
      ['without a motion', {}],
      ['with a motion', motionProps],
      ['with destroyOnHidden', { ...motionProps, destroyOnHidden: true }],
    ])('returns to where it was %s', async (_, props) => {
      const { state } = mountDrawer({ open: false, ...props }, () => <input class="field" />)
      await flush()
      state.open = true
      await flush()
      $('.field').focus()
      expect(document.activeElement).toBe($('.field'))
      state.open = false
      await flush()
      expect(document.activeElement).toBe(trigger)
    })

    it('does not return with focusTriggerAfterClose false', async () => {
      const { state } = mountDrawer({ open: false, focusTriggerAfterClose: false }, () => <input class="field" />)
      await flush()
      state.open = true
      await flush()
      $('.field').focus()
      state.open = false
      await flush()
      expect(document.activeElement).not.toBe(trigger)
    })

    it.each([[{}, true], [{ mask: false }, false], [{ mask: false, focusTrap: true }, true], [{ focusTrap: false }, false]])('is locked with %o: %s', async (props, locked) => {
      mountDrawer(props, () => <input class="field" />)
      await flush()
      trigger.focus()
      expect(document.activeElement === trigger).toBe(!locked)
      expect(!!document.activeElement!.closest('.vc-drawer')).toBe(locked)
    })
  })
})
