// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import Portal from '../src'

function press(key: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key }))
}

describe('portal', () => {
  const wrappers: any[] = []
  const render = (fn: () => any) => {
    const wrapper = mount(fn, { attachTo: document.body.appendChild(document.createElement('main')) })
    wrappers.push(wrapper)
    return wrapper
  }
  afterEach(() => {
    wrappers.splice(0).forEach(wrapper => wrapper.unmount())
    document.body.innerHTML = ''
  })

  it('renders into a container of its own while open', async () => {
    const open = shallowRef(false)
    render(() => <Portal open={open.value}><p class="child" /></Portal>)
    expect(document.querySelector('.child')).toBeNull()

    open.value = true
    await nextTick()
    const container = document.querySelector('.child')!.parentElement!
    expect(container.parentElement).toBe(document.body)

    open.value = false
    await nextTick()
    await nextTick()
    expect(document.querySelector('.child')).toBeNull()
    expect(container.isConnected).toBe(false)
  })

  it('keeps the content when it is not destroyed', async () => {
    const open = shallowRef(true)
    const autoDestroy = shallowRef(false)
    render(() => <Portal open={open.value} autoDestroy={autoDestroy.value}><p class="child" /></Portal>)
    open.value = false
    await nextTick()
    expect(document.querySelector('.child')).not.toBeNull()
    autoDestroy.value = true
    await nextTick()
    expect(document.querySelector('.child')).toBeNull()
  })

  it('renders into a given container, and inline for `false`', async () => {
    const container = document.body.appendChild(document.createElement('section'))
    container.id = 'target'
    const getContainer = shallowRef<any>('#target')
    const wrapper = render(() => <div class="host"><Portal open getContainer={getContainer.value}><p class="child" /></Portal></div>)
    const parent = () => document.querySelector('.child')!.parentElement
    expect(parent()).toBe(container)

    getContainer.value = false
    await nextTick()
    expect(parent()).toBe(wrapper.find('.host').element)

    getContainer.value = () => container
    await nextTick()
    expect(parent()).toBe(container)
  })

  it('finds a container that is mounted along with it', async () => {
    const target = shallowRef<HTMLElement>()
    render(() => <div ref={target} class="target"><Portal open getContainer={() => target.value!}><p class="child" /></Portal></div>)
    await nextTick()
    expect(document.querySelector('.target > .child')).not.toBeNull()
  })

  it('appends the containers of nested portals from the outside in', () => {
    render(() => (
      <Portal open>
        <p class="outer"><Portal open><p class="inner" /></Portal></p>
      </Portal>
    ))
    const outer = document.querySelector('.outer')!
    expect(outer.compareDocumentPosition(document.querySelector('.inner')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(document.querySelector('.inner')!.parentElement!.parentElement).toBe(document.body)
  })

  it('calls onEsc of every open portal and tells the top one', async () => {
    const outer = vi.fn()
    const inner = vi.fn()
    const open = shallowRef(true)
    render(() => (
      <div>
        <Portal open onEsc={outer}><p /></Portal>
        <Portal open={open.value} onEsc={inner}><p /></Portal>
      </div>
    ))
    press('Escape')
    expect(outer).toHaveBeenLastCalledWith(expect.objectContaining({ top: false }))
    expect(inner).toHaveBeenLastCalledWith(expect.objectContaining({ top: true }))

    open.value = false
    await nextTick()
    press('Escape')
    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).toHaveBeenLastCalledWith(expect.objectContaining({ top: true }))
  })

  it('locks the scroll of the page while open', async () => {
    const open = shallowRef(true)
    render(() => <Portal open={open.value} autoLock><p /></Portal>)
    const locked = () => Array.from(document.querySelectorAll('style')).some(style => style.innerHTML.includes('overflow-y: hidden'))
    await nextTick()
    expect(locked()).toBe(true)
    open.value = false
    await nextTick()
    expect(locked()).toBe(false)
  })

  it('replaces the child when its key changes', async () => {
    const key = shallowRef(1)
    render(() => <Portal open>{() => <p key={key.value} class="child" />}</Portal>)
    const child = document.querySelector('.child')
    key.value = 2
    await nextTick()
    expect(document.querySelector('.child')).not.toBeNull()
    expect(document.querySelector('.child')).not.toBe(child)
  })

  it('exposes the only child and follows it', async () => {
    const portal = shallowRef<any>()
    const kind = shallowRef('p')
    const Host = defineComponent(() => () => (
      <Portal ref={portal} open>
        {() => kind.value === 'p' ? <p class="child" /> : kind.value === 'b' ? <b class="child" /> : [<i class="child" />, <i />]}
      </Portal>
    ))
    render(() => <Host />)
    await nextTick()
    expect(portal.value.elementEl).toBe(document.querySelector('p.child'))
    kind.value = 'b'
    await nextTick()
    expect(portal.value.elementEl).toBe(document.querySelector('b.child'))
    kind.value = 'multiple'
    await nextTick()
    expect(portal.value.elementEl).toBeNull()
  })
})
