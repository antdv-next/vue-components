import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Host from './Host.vue'
import Wrap from './Wrap.vue'

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!

async function flush() {
  for (let i = 0; i < 4; i++) {
    await nextTick()
    vi.runAllTimers()
  }
}

function esc() {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
}

const motion = { motion: { name: 'move' }, maskMotion: { name: 'fade' } }

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('drawer in a plain Vapor app', () => {
  it('opens, updates and closes, and keeps the state of the content', async () => {
    const afterOpenChange = vi.fn()
    const base = { ...motion, afterOpenChange, width: 100 }
    const { state, host, instance } = mountVapor(Host, { options: { ...base, open: false }, text: 'a' })
    await flush()
    expect($('.vc-drawer')).toBeNull()

    state.options = { ...base, open: true }
    await flush()
    expect(host.contains($('.vc-drawer'))).toBe(false)
    expect(afterOpenChange.mock.calls).toEqual([[true]])
    const drawer = instance.getDrawer()
    expect(drawer.panel).toBe($('.vc-drawer-section'))
    expect(drawer.popupRef.panelRef).toBe($('.vc-drawer'))
    const counter = $('.counter')
    counter.click()
    state.text = 'b'
    state.options = { ...base, 'open': true, 'width': 200, 'class': 'own', 'data-a': '1', 'aria-label': 'label', 'zIndex': 5 }
    await flush()
    expect($('.counter')).toBe(counter)
    expect(counter.textContent!.trim()).toBe('b1')
    expect($('.vc-drawer-content-wrapper').style.width).toBe('200px')
    expect($('.vc-drawer-content-wrapper').dataset.a).toBe('1')
    expect($('.vc-drawer-section').className).toBe('vc-drawer-section own')
    expect($('.vc-drawer-section').getAttribute('aria-label')).toBe('label')
    expect($('.vc-drawer').style.zIndex).toBe('5')

    state.options = { ...base, open: false }
    await nextTick()
    expect($('.vc-drawer-content-wrapper').classList).toContain('move-leave')
    await flush()
    expect($('.vc-drawer-content-wrapper').style.display).toBe('none')
    expect($('.vc-drawer-section').className).toBe('vc-drawer-section')
    expect(afterOpenChange.mock.calls).toEqual([[true], [false]])
    state.options = { ...base, open: true }
    await flush()
    expect($('.counter')).toBe(counter)
    expect($('.vc-drawer-content-wrapper').style.display).toBe('')
  })

  it('destroys the content after closing', async () => {
    const onGone = vi.fn()
    const base = { ...motion, destroyOnHidden: true }
    const { state } = mountVapor(Host, { options: { ...base, open: true }, onGone })
    await flush()
    state.options = { ...base, open: false }
    await nextTick()
    expect($('.counter')).not.toBeNull()
    expect(onGone).not.toHaveBeenCalled()
    await flush()
    expect($('.vc-drawer')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it('renders hidden with forceRender without running the motion', async () => {
    const afterOpenChange = vi.fn()
    const base = { ...motion, forceRender: true, afterOpenChange }
    const { state } = mountVapor(Host, { options: { ...base, open: false } })
    await flush()
    expect($('.vc-drawer-content-wrapper').style.display).toBe('none')
    expect(afterOpenChange).not.toHaveBeenCalled()
    state.options = { ...base, open: true }
    await flush()
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('closes by the mask and Escape, the inner one first, and is pushed by it', async () => {
    const onClose = vi.fn()
    const onInnerClose = vi.fn()
    const { state } = mountVapor(Host, { options: { open: true, onClose }, innerOptions: { open: true, onClose: onInnerClose } })
    await flush()
    expect($('.outer .vc-drawer-content-wrapper').style.transform).toBe('translateX(-180px)')
    $('.outer .vc-drawer-mask').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    esc()
    expect(onInnerClose).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
    state.innerOptions = { open: false }
    await flush()
    expect($('.outer .vc-drawer-content-wrapper').style.transform).toBe('')
    esc()
    expect(onClose).toHaveBeenCalledTimes(2)
    // Without listeners
    state.options = { open: true }
    await flush()
    $('.outer .vc-drawer-mask').click()
    $('.outer .vc-drawer-section').click()
    esc()
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('is resized by its dragger', async () => {
    const onResize = vi.fn()
    mountVapor(Host, { options: { open: true, placement: 'left', defaultSize: 100, resizable: { onResize } } })
    await flush()
    $('.vc-drawer-resizable-dragger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 0 }))
    await nextTick()
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 25 }))
    await nextTick()
    expect(onResize.mock.calls).toEqual([[125]])
    expect($('.vc-drawer-content-wrapper').style.width).toBe('125px')
    expect($('.vc-drawer-content-wrapper').classList).toContain('vc-drawer-content-wrapper-dragging')
    document.dispatchEvent(new MouseEvent('mouseup'))
    await nextTick()
    expect($('.vc-drawer-content-wrapper').classList).not.toContain('vc-drawer-content-wrapper-dragging')
  })

  it('gives the focus back', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 10, height: 10 } as DOMRect)
    const trigger = document.body.appendChild(document.createElement('button'))
    trigger.focus()
    const { state } = mountVapor(Host, { options: { ...motion, open: true } })
    await flush()
    expect(document.activeElement!.closest('.vc-drawer')).not.toBeNull()
    state.options = { ...motion, open: false }
    await flush()
    expect(document.activeElement).toBe(trigger)
    trigger.remove()
  })

  describe('drawerRender', () => {
    it('wraps the panel in a component with createNode', async () => {
      const left = ref(0)
      const onGone = vi.fn()
      const drawerRender = (node: any) => createNode(Wrap, () => ({ left: left.value }), { default: () => node })
      const { state } = mountVapor(Host, { options: { open: true, drawerRender }, text: 'a', onGone })
      await flush()
      const wrap = $('.wrap')
      expect(wrap.firstElementChild).toBe($('.vc-drawer-section'))
      const counter = $('.counter')
      counter.click()
      left.value = 5
      state.text = 'b'
      state.options = { open: true, drawerRender, class: 'own' }
      await flush()
      expect($('.wrap')).toBe(wrap)
      expect(wrap.style.left).toBe('5px')
      expect(counter.textContent!.trim()).toBe('b1')
      expect($('.vc-drawer-section').classList).toContain('own')
      expect(onGone).not.toHaveBeenCalled()
    })

    it('can come and go while the drawer is open', async () => {
      const onGone = vi.fn()
      const wrap = (node: any) => createNode(Wrap, () => ({ left: 1 }), { default: () => node })
      const { state } = mountVapor(Host, { options: { open: true }, onGone })
      await flush()
      const panel = $('.vc-drawer-section')
      for (const [drawerRender, parent] of [
        [wrap, '.wrap'],
        [undefined, '.vc-drawer-content-wrapper'],
        [(node: any) => node, '.vc-drawer-content-wrapper'],
        [wrap, '.wrap'],
        [undefined, '.vc-drawer-content-wrapper'],
      ] as const) {
        state.options = { open: true, drawerRender }
        await flush()
        expect(document.querySelectorAll('.vc-drawer-section')).toHaveLength(1)
        expect($('.vc-drawer-section')).toBe(panel)
        expect(panel.parentElement).toBe($(parent))
      }
      expect($('.wrap')).toBeNull()
      expect(onGone).not.toHaveBeenCalled()
    })

    it('can return the same element again, or fail', async () => {
      const size = ref(1)
      const box = document.createElement('section')
      const drawerRender = (node: any) => {
        if (size.value > 2)
          throw new Error('too big')
        if (!box.firstChild)
          box.append(node)
        box.title = String(size.value)
        return box
      }
      mountVapor(Host, { options: { open: true, drawerRender } })
      await flush()
      const content = $('.vc-drawer-section')
      size.value = 2
      await flush()
      expect(box.title).toBe('2')
      expect(box.isConnected).toBe(true)
      expect(content.parentElement).toBe(box)

      size.value = 3
      await expect(nextTick()).rejects.toThrow('too big')
      expect(box.isConnected).toBe(true)
      expect(content.parentElement).toBe(box)
    })

    it('keeps the focus when it puts the panel into a new wrapper', async () => {
      const left = ref(0)
      const drawerRender = (node: any) => {
        const now = left.value
        return createNode(Wrap, () => ({ left: now }), { default: () => node })
      }
      mountVapor(Host, { options: { open: true, drawerRender } })
      await flush()
      const target = $('.counter')
      target.tabIndex = 0
      target.focus()
      left.value = 5
      await flush()
      expect($('.wrap').style.left).toBe('5px')
      expect(document.activeElement).toBe(target)
    })

    it('keeps the state of the panel when it runs again', async () => {
      const mode = ref('wrap')
      const onGone = vi.fn()
      const drawerRender = (node: any) => {
        if (mode.value === 'none')
          return null
        if (mode.value === 'same')
          return node
        const section = document.createElement('section')
        section.append(node)
        return section
      }
      const { state, instance } = mountVapor(Host, { options: { open: true, drawerRender }, onGone })
      await flush()
      const counter = $('.counter')
      const panel = $('.vc-drawer-section')
      expect(counter.closest('section')).not.toBeNull()
      counter.click()
      mode.value = 'same'
      await flush()
      expect($('section')).toBeNull()
      expect($('.vc-drawer-content-wrapper').firstElementChild).toBe(panel)
      mode.value = 'none'
      await flush()
      expect($('.vc-drawer-content-wrapper').children).toHaveLength(0)
      state.text = 'later'
      mode.value = 'wrap'
      await flush()
      expect($('.counter')).toBe(counter)
      expect(counter.textContent!.trim()).toBe('later1')
      state.options = { open: true }
      await flush()
      expect($('.vc-drawer-content-wrapper').firstElementChild).toBe(panel)
      expect(instance.getDrawer().panel).toBe(panel)
      expect(onGone).not.toHaveBeenCalled()
      state.gone = true
      await flush()
      expect(onGone).toHaveBeenCalledTimes(1)
    })
  })

  it('leaves nothing behind when it is unmounted', async () => {
    const onGone = vi.fn()
    const panelRef = vi.fn()
    const { state } = mountVapor(Host, { options: { ...motion, open: true, panelRef }, onGone })
    await flush()
    expect(panelRef.mock.calls).toEqual([[$('.vc-drawer-section')]])
    expect(document.querySelector('style')).not.toBeNull()
    state.gone = true
    await flush()
    expect($('.vc-drawer')).toBeNull()
    expect(document.querySelector('style')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(1)
    expect(panelRef).toHaveBeenLastCalledWith(null)
    esc()
  })
})
