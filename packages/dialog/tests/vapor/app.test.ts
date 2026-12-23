import createNode from '@v-c/util/dist/createNode'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineVaporComponent, nextTick, onUnmounted, ref, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { Panel } from '../../src'
import DragBox from './DragBox.vue'
import Host from './Host.vue'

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

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('dialog in a plain Vapor app', () => {
  it('opens, updates and closes, and keeps the state of the content', async () => {
    const afterOpenChange = vi.fn()
    const afterClose = vi.fn()
    const base = { title: 'Title', footer: 'Footer', transitionName: 'zoom', afterOpenChange, afterClose }
    const { state, host } = mountVapor(Host, { options: { ...base, visible: false }, text: 'a' })
    await flush()
    expect($('.vc-dialog-root')).toBeNull()

    state.options = { ...base, visible: true }
    await flush()
    expect(host.contains($('.vc-dialog-root'))).toBe(false)
    expect($('.vc-dialog-title').textContent).toBe('Title')
    expect($('.vc-dialog-footer').textContent).toBe('Footer')
    expect($('.vc-dialog').getAttribute('aria-labelledby')).toBe($('.vc-dialog-title').id)
    expect(afterOpenChange.mock.calls).toEqual([[true]])
    const counter = $('.counter')
    counter.click()
    state.text = 'b'
    state.options = { ...base, visible: true, title: 'Other', footer: undefined, width: 100 }
    await flush()
    expect($('.counter')).toBe(counter)
    expect(counter.textContent!.trim()).toBe('b1')
    expect($('.vc-dialog-title').textContent).toBe('Other')
    expect($('.vc-dialog-footer')).toBeNull()
    expect($('.vc-dialog').style.width).toBe('100px')

    state.options = { ...base, visible: false }
    await flush()
    expect($('.vc-dialog-wrap').style.display).toBe('none')
    expect($('.vc-dialog').style.display).toBe('none')
    expect($('.vc-dialog-mask')).toBeNull()
    expect(afterOpenChange.mock.calls).toEqual([[true], [false]])
    expect(afterClose).toHaveBeenCalledTimes(1)
    state.options = { ...base, visible: true }
    await flush()
    expect($('.counter')).toBe(counter)
    expect($('.vc-dialog').style.display).toBe('')
  })

  it('destroys the content after closing, or with the app', async () => {
    const onGone = vi.fn()
    const afterClose = vi.fn()
    const base = { destroyOnHidden: true, transitionName: 'zoom', afterClose }
    const { state } = mountVapor(Host, { options: { ...base, visible: true }, onGone })
    await flush()
    state.options = { ...base, visible: false }
    await nextTick()
    // The motion still runs
    expect($('.vc-dialog').className).toContain('zoom-leave')
    await flush()
    expect($('.vc-dialog-root')).toBeNull()
    expect(afterClose).toHaveBeenCalledTimes(1)
    expect(onGone).toHaveBeenCalledTimes(1)
    state.options = { ...base, visible: true }
    await flush()
    expect($('.counter').textContent!.trim()).toBe('0')
  })

  it('renders hidden with forceRender without running the motion', async () => {
    const afterOpenChange = vi.fn()
    const base = { forceRender: true, transitionName: 'zoom', afterOpenChange }
    const { state } = mountVapor(Host, { options: { ...base, visible: false } })
    await flush()
    const counter = $('.counter')
    expect($('.vc-dialog').style.display).toBe('none')
    expect(afterOpenChange).not.toHaveBeenCalled()
    state.options = { ...base, visible: true }
    await flush()
    expect($('.vc-dialog').style.display).toBe('')
    expect($('.counter')).toBe(counter)
    expect(afterOpenChange.mock.calls).toEqual([[true]])
  })

  it('closes by the button, the mask and Escape, the inner one first', async () => {
    const onClose = vi.fn()
    const onInnerClose = vi.fn()
    const { state } = mountVapor(Host, { options: { visible: true, onClose }, innerOptions: { visible: true, onClose: onInnerClose } })
    await flush()
    const wrap = $('.vc-dialog-wrap')
    wrap.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    wrap.click()
    $('.vc-dialog-close').click()
    expect(onClose).toHaveBeenCalledTimes(2)
    esc()
    expect(onClose).toHaveBeenCalledTimes(2)
    expect(onInnerClose).toHaveBeenCalledTimes(1)
    state.innerOptions = { visible: false }
    await flush()
    esc()
    expect(onClose).toHaveBeenCalledTimes(3)
    // Without listeners
    state.options = { visible: true }
    await flush()
    wrap.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    wrap.click()
    $('.vc-dialog-close').click()
    esc()
  })

  it('renders each kind of content for the title', async () => {
    const Bold = defineVaporComponent(() => template('<b>component</b>')())
    const { state } = mountVapor(Host, { options: { visible: true, title: 'text' } })
    await flush()
    for (const [title, text] of [
      [() => 'function', 'function'],
      [template('<p>dom</p>')(), 'dom'],
      [Bold, 'component'],
      [0, '0'],
      [['a', 1], 'a1'],
    ] as any[]) {
      state.options = { visible: true, title }
      await flush()
      expect($('.vc-dialog-title').textContent).toBe(text)
    }
  })

  it('moves the focus back', async () => {
    const { state, host } = mountVapor(Host, { options: { visible: false } })
    const trigger = host.appendChild(document.createElement('button'))
    trigger.focus()
    state.options = { visible: true }
    await flush()
    $('.field').focus()
    state.options = { visible: false }
    await flush()
    expect(document.activeElement).toBe(trigger)
  })

  it('exposes focus on a panel, and gives the element to panelRef', async () => {
    const holderRef = vi.fn()
    const { instance } = mountVapor(Panel, { prefixCls: 'p', visible: true, holderRef })
    instance.focus()
    expect(document.activeElement).toBe($('.p'))
    expect(holderRef.mock.calls).toEqual([[$('.p')]])
    const panelRef = vi.fn()
    mountVapor(Host, { options: { visible: true, panelRef } })
    await flush()
    expect(panelRef.mock.calls).toEqual([[$('.vc-dialog')]])
  })

  describe('modalRender', () => {
    it('gets a node for a component, in both modes the same way', async () => {
      const left = ref(0)
      const onGone = vi.fn()
      const modalRender = (node: any) => createNode(DragBox, () => ({ left: left.value }), { default: () => node })
      const { state } = mountVapor(Host, { options: { visible: true, title: 'a', modalRender }, onGone })
      await flush()
      const box = $('.drag-box')
      const counter = $('.counter')
      expect(box.parentElement).toBe($('.vc-dialog'))
      expect(box.firstElementChild).toBe($('.vc-dialog-container'))
      counter.click()
      left.value = 5
      state.text = 'b'
      state.options = { ...state.options, title: 'c' }
      await flush()
      expect($('.drag-box')).toBe(box)
      expect(box.style.left).toBe('5px')
      expect(counter.textContent!.trim()).toBe('b1')
      expect($('.vc-dialog-title').textContent).toBe('c')
      expect(onGone).not.toHaveBeenCalled()
    })

    it('can come and go while the dialog is open', async () => {
      const onGone = vi.fn()
      const wrap = (node: any) => createNode(DragBox, () => ({ left: 1 }), { default: () => node })
      const { state } = mountVapor(Host, { options: { visible: true }, onGone })
      await flush()
      const container = $('.vc-dialog-container')
      for (const [modalRender, parent] of [
        [wrap, '.drag-box'],
        [undefined, '.vc-dialog'],
        [(node: any) => node, '.vc-dialog'],
        [wrap, '.drag-box'],
        [(node: any) => wrap(node), '.drag-box'],
        [undefined, '.vc-dialog'],
      ] as const) {
        state.options = { visible: true, modalRender }
        await flush()
        expect(document.querySelectorAll('.vc-dialog-container')).toHaveLength(1)
        expect($('.vc-dialog-container')).toBe(container)
        expect(container.parentElement).toBe($(parent))
      }
      expect($('.drag-box')).toBeNull()
      expect(onGone).not.toHaveBeenCalled()
    })

    it('can return the same element again, or fail', async () => {
      const size = ref(1)
      const box = document.createElement('section')
      const modalRender = (node: any) => {
        if (size.value > 2)
          throw new Error('too big')
        if (!box.firstChild)
          box.append(node)
        box.title = String(size.value)
        return box
      }
      mountVapor(Host, { options: { visible: true, modalRender } })
      await flush()
      const content = $('.vc-dialog-container')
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

    it('keeps the focus when it puts the content into a new wrapper', async () => {
      const left = ref(0)
      const modalRender = (node: any) => {
        const now = left.value
        return createNode(DragBox, () => ({ left: now }), { default: () => node })
      }
      mountVapor(Host, { options: { visible: true, modalRender } })
      await flush()
      const target = $('.field')
      target.tabIndex = 0
      target.focus()
      left.value = 5
      await flush()
      expect($('.drag-box').style.left).toBe('5px')
      expect(document.activeElement).toBe(target)
    })

    it('keeps the state of the content when it runs again', async () => {
      const mode = ref('wrap')
      const onGone = vi.fn()
      const onWrapGone = vi.fn()
      const Wrap = defineVaporComponent(() => {
        onUnmounted(onWrapGone)
        return template('<i class="wrap"></i>')()
      })
      const modalRender = (node: any) => {
        if (mode.value === 'none')
          return null
        if (mode.value === 'same')
          return node
        const section = document.createElement('section')
        section.append(node)
        return [createNode(Wrap), section]
      }
      const { state } = mountVapor(Host, { options: { visible: true, modalRender }, onGone })
      await flush()
      const counter = $('.counter')
      expect(counter.closest('section')!.previousElementSibling!.className).toBe('wrap')
      counter.click()
      mode.value = 'same'
      await flush()
      expect($('section')).toBeNull()
      expect($('.wrap')).toBeNull()
      expect(onWrapGone).toHaveBeenCalledTimes(1)
      expect($('.vc-dialog').firstElementChild).toBe($('.vc-dialog-container'))
      mode.value = 'none'
      await flush()
      expect($('.vc-dialog').children).toHaveLength(0)
      state.text = 'later'
      mode.value = 'wrap'
      await flush()
      expect($('.counter')).toBe(counter)
      expect(counter.textContent!.trim()).toBe('later1')
      state.options = { visible: true }
      await flush()
      expect($('.vc-dialog').firstElementChild).toBe($('.vc-dialog-container'))
      expect($('.counter')).toBe(counter)
      expect(onGone).not.toHaveBeenCalled()
    })
  })

  it('leaves nothing behind when it is unmounted', async () => {
    const onGone = vi.fn()
    const { state } = mountVapor(Host, { options: { visible: true, transitionName: 'zoom' }, onGone })
    await flush()
    expect($('.vc-dialog-root')).not.toBeNull()
    expect(document.querySelector('style')).not.toBeNull()
    state.gone = true
    await flush()
    expect($('.vc-dialog-root')).toBeNull()
    expect(document.querySelector('style')).toBeNull()
    expect(onGone).toHaveBeenCalledTimes(1)
    esc()
  })
})
