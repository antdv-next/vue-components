import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive } from 'vue'
import Drawer from '../src'

async function flush() {
  for (let i = 0; i < 4; i += 1)
    await nextTick()
}

async function pressEscape() {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  await flush()
}

// react-component/drawer#637
describe('escape with forceRender', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not close a hidden drawer before or after it opens', async () => {
    const onClose = vi.fn()
    const state = reactive({ open: false })
    const wrapper = mount(defineComponent(() => () => (
      <Drawer open={state.open} forceRender keyboard onClose={onClose}>
        <input class="editor" />
      </Drawer>
    )), { attachTo: document.body })
    await flush()
    const editor = document.querySelector('.editor')
    expect(editor).toBeTruthy()
    await pressEscape()
    expect(onClose).not.toHaveBeenCalled()

    state.open = true
    await flush()
    await pressEscape()
    expect(onClose).toHaveBeenCalledTimes(1)

    state.open = false
    await flush()
    await pressEscape()
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.editor')).toBe(editor)
    wrapper.unmount()
  })

  it('lets a visible drawer handle Escape when its sibling is preloaded later', async () => {
    const visibleClose = vi.fn()
    const hiddenClose = vi.fn()
    const state = reactive({ preload: false })
    const wrapper = mount(defineComponent(() => () => (
      <>
        <Drawer open keyboard onClose={visibleClose} />
        <Drawer open={false} keyboard forceRender={state.preload} onClose={hiddenClose}>
          <span class="preloaded">Preloaded</span>
        </Drawer>
      </>
    )), { attachTo: document.body })
    await flush()
    state.preload = true
    await flush()
    expect(document.querySelector('.preloaded')).toBeTruthy()
    await pressEscape()
    expect(hiddenClose).not.toHaveBeenCalled()
    expect(visibleClose).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('handles Escape in a drawer opened last even when preloaded first', async () => {
    const preloadedClose = vi.fn()
    const siblingClose = vi.fn()
    const state = reactive({ preloaded: false, sibling: false })
    const wrapper = mount(defineComponent(() => () => (
      <>
        <Drawer forceRender keyboard open={state.preloaded} onClose={preloadedClose} />
        <Drawer keyboard open={state.sibling} onClose={siblingClose} />
      </>
    )), { attachTo: document.body })
    await flush()
    state.sibling = true
    await flush()
    state.preloaded = true
    await flush()
    await pressEscape()
    expect(preloadedClose).toHaveBeenCalledTimes(1)
    expect(siblingClose).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not lock page scroll for a hidden preloaded drawer', async () => {
    const wrapper = mount(Drawer, {
      props: { open: false, forceRender: true },
      attachTo: document.body,
    })
    await flush()
    const locked = () => Array.from(document.querySelectorAll('style'))
      .some(style => style.textContent?.includes('overflow-y: hidden'))
    expect(locked()).toBe(false)
    await wrapper.setProps({ open: true })
    await flush()
    expect(locked()).toBe(true)
    wrapper.unmount()
  })
})
