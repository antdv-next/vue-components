import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import MutateObserver from '../../src'
import Host from '../Host.vue'

function takeRecords(onMutate: ReturnType<typeof vi.fn>) {
  const records = onMutate.mock.calls.flatMap(([mutations]) => mutations as MutationRecord[])
  onMutate.mockClear()
  return records.map(({ target, attributeName }) => `${(target as Element).localName} ${attributeName}`).sort()
}

describe('mutate observer in a plain Vapor app', () => {
  it('reports changes with the current options and stops', async () => {
    const onMutate = vi.fn()
    const { host, state, instance } = mountVapor(Host, { kind: 'p', title: 'a', onMutate })
    const p = host.querySelector('p')!
    expect(instance.child).toBe(p)
    expect(host.children).toHaveLength(1)
    await nextTick()
    state.title = 'b'
    await nextTick()
    await nextTick()
    expect(takeRecords(onMutate)).toEqual(['i class', 'p class'])

    state.options = { attributeFilter: ['title'] }
    await nextTick()
    state.title = 'c'
    await nextTick()
    await nextTick()
    expect(takeRecords(onMutate)).toEqual(['p title'])

    state.kind = 'none'
    await nextTick()
    p.title = 'gone'
    await nextTick()
    expect(onMutate).not.toHaveBeenCalled()
  })

  it('follows other children and what a component renders', async () => {
    const onMutate = vi.fn()
    const { host, state } = mountVapor(Host, { kind: 'p', title: 'a', onMutate })
    for (const [kind, tag, name] of [['b', 'u', 'b'], ['component', 'u', 'u'], ['component', 'em', 'em'], ['p', 'u', 'p']]) {
      Object.assign(state, { kind, tag })
      await nextTick()
      await nextTick()
      onMutate.mockClear()
      host.querySelector(name)!.classList.add('x')
      await nextTick()
      expect(takeRecords(onMutate)).toEqual([`${name} class`])
    }
  })

  it('observes a DOM node of a slot function, and needs a child', async () => {
    const onMutate = vi.fn()
    const element = document.createElement('div')
    const { host } = mountVapor(MutateObserver, { onMutate }, { default: () => element })
    expect(element.parentElement).toBe(host)
    await nextTick()
    element.className = 'x'
    await nextTick()
    expect(takeRecords(onMutate)).toEqual(['div class'])

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mountVapor(MutateObserver)
    expect(error).toHaveBeenCalledWith('MutationObserver need children props')
    error.mockRestore()
  })
})
