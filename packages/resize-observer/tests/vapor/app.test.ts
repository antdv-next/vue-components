import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { _el, _rs } from '../../src/utils/observerUtil'
import Host from './Host.vue'

describe('resize observer in a plain Vapor app', () => {
  it('reports sizes and stops while disabled', async () => {
    const onResize = vi.fn()
    const { host, state } = mountVapor(Host, { kind: 'p', onResize, disabled: false })
    const p = host.querySelector('p')!
    _rs!([{ target: p } as any])
    await nextTick()
    expect(onResize).toHaveBeenCalledWith(expect.objectContaining({ offsetWidth: 0 }), p)

    state.disabled = true
    await nextTick()
    expect(_el!.has(p)).toBe(false)
  })

  it('follows the root of the slot, through nested observers', async () => {
    const { host, state } = mountVapor(Host, { kind: 'p', onResize: undefined, disabled: false })
    let previous = host.querySelector('p')!
    for (const [kind, listeners] of [['b', 1], ['u', 2], ['i', 2], ['p', 1]] as const) {
      state.kind = kind
      await nextTick()
      const element = host.querySelector(kind)!
      expect(_el!.get(element)?.size).toBe(listeners)
      expect(_el!.has(previous)).toBe(false)
      previous = element as any
    }
  })

  it('follows a component that replaces its own root', async () => {
    const { host, state } = mountVapor(Host, { kind: 'component', tag: 'em', disabled: false })
    const em = host.querySelector('em')!
    // By the one around the component and the one in it
    expect(_el!.get(em)?.size).toBe(2)
    state.tag = 'strong'
    await nextTick()
    expect(_el!.has(em)).toBe(false)
    expect(_el!.get(host.querySelector('strong')!)?.size).toBe(2)
  })
})
