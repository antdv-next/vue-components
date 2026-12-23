import createNode from '@v-c/util/dist/createNode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Segmented from '../../src'
import Wrap from '../Wrap.vue'
import Host from './Host.vue'

function mountSegmented(props: Record<string, any>) {
  const { host, ...rest } = mountVapor(Segmented, { options: ['a', 'b', 'c'], ...props })
  const queryAll = <T extends HTMLElement>(selector: string) => Array.from(host.querySelectorAll<T>(selector))
  return {
    ...rest,
    host,
    root: host.firstElementChild as HTMLElement,
    queryAll,
    inputs: () => queryAll<HTMLInputElement>('input'),
    checked: () => queryAll<HTMLInputElement>('input').map(input => input.checked),
  }
}

describe('segmented in a plain Vapor app', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('selects when uncontrolled', async () => {
    const onChange = vi.fn()
    const { inputs, checked, queryAll } = mountSegmented({ defaultValue: 'b', onChange })
    expect(checked()).toEqual([false, true, false])
    inputs()[2]!.click()
    await nextTick()
    expect(onChange.mock.calls).toEqual([['c']])
    expect(checked()).toEqual([false, false, true])
    expect(queryAll('label')[2]!.className).toBe('vc-segmented-item vc-segmented-item-selected vc-segmented-item-selected-text')
  })

  it('stays with a controlled value and follows it', async () => {
    const { inputs, checked, state } = mountSegmented({ value: 'a', name: 'group' })
    inputs()[1]!.click()
    expect(checked()).toEqual([false, true, false])
    await nextTick()
    await nextTick()
    expect(checked()).toEqual([true, false, false])
    state.value = 'c'
    await nextTick()
    expect(checked()).toEqual([false, false, true])
    state.value = undefined
    await nextTick()
    expect(checked()).toEqual([false, false, false])
  })

  it('moves with the keyboard', async () => {
    const { inputs, checked, queryAll } = mountSegmented({ options: ['a', { value: 'b', label: 'B', disabled: true }, 'c'] })
    const [input] = inputs()
    input!.dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true }))
    input!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextTick()
    expect(checked()).toEqual([false, false, true])
    expect(queryAll('label').map(label => label.classList.contains('vc-segmented-item-focused'))).toEqual([false, false, true])
  })

  it('renders text, DOM nodes and functions as labels, and follows the options', async () => {
    const node = document.createElement('b')
    const { state, queryAll } = mountSegmented({
      options: [1, { value: 'node', label: node }, { value: 'fn', label: () => 'text', class: 'opt', id: 'x' }],
    })
    const labels = queryAll('.vc-segmented-item-label')
    expect(labels[0]!.textContent).toBe('1')
    expect(labels[1]!.firstElementChild).toBe(node)
    expect(labels[2]!.textContent).toBe('text')
    expect(queryAll('#x')[0]!.className).toBe('opt opt vc-segmented-item')

    state.options = [{ value: 1, label: 'one' }, 2]
    await nextTick()
    expect(queryAll('label').map(label => label.textContent)).toEqual(['one', '2'])
  })

  it('keeps the content of a label when the options are replaced by equal ones', async () => {
    const label = vi.fn(() => document.createElement('b'))
    const { state, queryAll } = mountSegmented({ options: [{ value: 'a', label }, { value: 'b', label }] })
    const nodes = queryAll('b')
    state.options = [...state.options.map((option: any) => ({ ...option })), 'c']
    await nextTick()
    expect(queryAll('b')).toEqual(nodes)
    expect(label).toHaveBeenCalledTimes(2)
  })

  it('changes and removes attributes after mount', async () => {
    const { root, state } = mountSegmented({ 'aria-label': 'mine', 'data-a': '1', 'class': 'x', 'disabled': true })
    expect(root.className).toBe('vc-segmented vc-segmented-disabled x x')
    Object.assign(state, { 'aria-label': 'other', 'class': 'y', 'disabled': false })
    delete state['data-a']
    await nextTick()
    expect(root.getAttribute('aria-label')).toBe('other')
    expect(root.hasAttribute('data-a')).toBe(false)
    expect(root.className).toBe('vc-segmented y y')
    delete state['aria-label']
    await nextTick()
    expect(root.getAttribute('aria-label')).toBe('segmented control')
  })

  it('renders items with `itemRender`, and updates them in place', async () => {
    const itemRender = vi.fn((node: any, { item }: any) => createNode(Wrap, () => ({ title: item.value }), { default: () => node }))
    const { inputs, checked, queryAll, state } = mountSegmented({ itemRender })
    expect(queryAll('section > label > input + div').map(label => label.textContent)).toEqual(['a', 'b', 'c'])
    expect(queryAll('section').map(section => section.title)).toEqual(['a', 'b', 'c'])
    const [label] = queryAll('label')
    itemRender.mockClear()
    inputs()[1]!.click()
    await nextTick()
    expect(checked()).toEqual([false, true, false])
    expect(queryAll('label')[0]).toBe(label)
    expect(itemRender).not.toHaveBeenCalled()

    state.itemRender = undefined
    await nextTick()
    expect(queryAll('section')).toHaveLength(0)
    expect(queryAll('label')).toHaveLength(3)
  })

  it('shows the thumb while it moves', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    const { queryAll, state } = mountSegmented({ value: 'a' })
    await nextTick()
    state.value = 'c'
    await nextTick()
    await nextTick()
    expect(queryAll('.vc-segmented-thumb')).toHaveLength(1)
    expect(queryAll('.vc-segmented-item-selected')).toHaveLength(0)
    await vi.waitFor(() => expect(queryAll('.vc-segmented-item-selected')).toHaveLength(1))
    expect(queryAll('.vc-segmented-thumb')).toHaveLength(0)
  })

  it('unmounts in the middle of a motion', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    const clear = vi.spyOn(globalThis, 'clearTimeout')
    const { host, state } = mountVapor(Host, { show: true, value: 'a' })
    await nextTick()
    state.value = 'c'
    await nextTick()
    await nextTick()
    expect(host.querySelector('.vc-segmented-thumb')).toBeTruthy()
    clear.mockClear()
    state.show = false
    await nextTick()
    expect(clear).toHaveBeenCalled()
    expect(host.querySelector('*')).toBeNull()
  })
})
