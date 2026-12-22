import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Host from './Host.vue'

const props = { open: true, other: false, getContainer: undefined, autoLock: false, onEsc: undefined }
const find = (selector: string) => document.querySelector(selector)

describe('portal in a plain Vapor app', () => {
  it('opens and closes in containers of its own, in order', async () => {
    const { state } = mountVapor(Host, { ...props, open: false })
    expect(find('.child')).toBeNull()

    state.open = true
    await nextTick()
    const container = find('.child')!.parentElement!
    expect(container.parentElement).toBe(document.body)
    expect(container.compareDocumentPosition(find('.inner')!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

    state.open = false
    await nextTick()
    await nextTick()
    expect(find('.child')).toBeNull()
    expect(container.isConnected).toBe(false)
  })

  it('moves between containers and inline', async () => {
    const target = document.body.appendChild(document.createElement('section'))
    const { host, state } = mountVapor(Host, { ...props, getContainer: () => target })
    await nextTick()
    expect(find('.child')!.parentElement).toBe(target)
    state.getContainer = false
    await nextTick()
    expect(find('.child')!.parentElement).toBe(host.querySelector('.host'))
    target.remove()
  })

  it('exposes the child and follows it', async () => {
    const { instance, state } = mountVapor(Host, props)
    await nextTick()
    expect(instance.portal.elementEl).toBe(find('p.child'))
    state.other = true
    await nextTick()
    expect(instance.portal.elementEl).toBe(find('b.child'))
  })

  it('handles Escape and locks the page', async () => {
    const onEsc = vi.fn()
    mountVapor(Host, { ...props, autoLock: true, onEsc })
    await nextTick()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(onEsc).toHaveBeenCalledTimes(1)
    expect(document.head.innerHTML + document.body.innerHTML).toContain('overflow-y: hidden')
  })
})
