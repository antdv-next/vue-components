import createNode from '@v-c/util/dist/createNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Rate from '../../src'
import Heart from '../Heart.vue'
import Host from '../Host.vue'
import { fireKey, fireMouse, getLevels, getStars, mockLayout } from '../util'
import Wrap from '../Wrap.vue'

afterEach(() => vi.restoreAllMocks())

describe('rate in a plain Vapor app', () => {
  it('renders, follows its props and reports changes', async () => {
    const onChange = vi.fn()
    const onHoverChange = vi.fn()
    const { host, state } = mountVapor(Rate, { count: 3, defaultValue: 1, allowHalf: true, onChange, onHoverChange })
    const root = host.querySelector('ul')!
    mockLayout(root)
    expect(getLevels(root)).toBe('1 0 0')
    expect(root.textContent).toBe('★★★★★★')

    const [first, second] = getStars(root)
    await fireMouse('mousemove', second.firstElementChild!, 25)
    expect(getLevels(root)).toBe('1 .5 0')
    expect(onHoverChange).toHaveBeenLastCalledWith(1.5)
    await fireMouse('click', second.firstElementChild!, 35)
    expect(onChange).toHaveBeenLastCalledWith(2)
    await fireKey(root, KeyCode.LEFT)
    expect(getLevels(root)).toBe('1 .5 0')

    Object.assign(state, { count: 2, character: 'A', disabled: true })
    await nextTick()
    expect(getStars(root)).toEqual([first, second])
    expect(root.textContent).toBe('AAAA')
    expect(root.className).toBe('vc-rate vc-rate-disabled')
    await fireMouse('click', first.firstElementChild!)
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('is controlled by a template and exposes its methods', async () => {
    const { host, state, instance } = mountVapor(Host, { rate: { count: 3 } })
    const root = host.querySelector('ul')!
    expect([root.className, root.dataset.id]).toEqual(['vc-rate mine', 'x'])
    await fireMouse('click', getStars(root)[2].firstElementChild!)
    expect(instance.value).toBe(3)
    expect(getLevels(root)).toBe('1 1 1')
    instance.rate.focus()
    await nextTick()
    expect(document.activeElement).toBe(root)
    expect(getLevels(root)).toBe('1 1 1*')
    instance.rate.blur()
    expect(document.activeElement).toBe(document.body)
    state.rate = { count: 1, direction: 'rtl' }
    await nextTick()
    expect(getStars(root)).toHaveLength(1)
    expect(root.className).toBe('vc-rate mine vc-rate-rtl')
  })

  it('creates the character of a function for each place, and again only if needed', async () => {
    const create = (text: string) => Object.assign(document.createElement('b'), { textContent: text })
    const { host, state } = mountVapor(Rate, { count: 2, value: 1, character: ({ index }: any) => create(`${index}`) })
    const root = host.querySelector('ul')!
    const elements = Array.from(root.querySelectorAll('b'))
    expect(elements.map(el => el.textContent)).toEqual(['0', '0', '1', '1'])
    state.value = 2
    await nextTick()
    expect(Array.from(root.querySelectorAll('b'))).toEqual(elements)

    state.character = ({ index, value }: any) => create(index < value ? 'on' : 'off')
    await nextTick()
    expect(root.textContent).toBe('onononon')
    state.value = 1
    await nextTick()
    expect(root.textContent).toBe('ononoffoff')
  })

  it('shows a component, and unmounts it', async () => {
    const onUnmount = vi.fn()
    const { host, state } = mountVapor(Rate, { count: 2, character: Heart })
    expect(host.querySelectorAll('.heart')).toHaveLength(4)
    state.character = () => createNode(Heart, () => ({ onUnmount }))
    await nextTick()
    expect(host.querySelectorAll('.heart')).toHaveLength(4)
    state.count = 1
    await nextTick()
    expect(onUnmount).toHaveBeenCalledTimes(2)
    state.character = 'A'
    await nextTick()
    expect(onUnmount).toHaveBeenCalledTimes(4)
    expect(host.textContent).toBe('AA')
  })

  it('warns about content that cannot be shown twice', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const node = Object.assign(document.createElement('i'), { textContent: 'x' })
    const { host, state } = mountVapor(Rate, { count: 2, character: node })
    expect(host.querySelectorAll('i')).toHaveLength(4)
    expect(node.isConnected).toBe(false)
    expect(error).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Pass a function or a component instead'))
    state.character = ['a', node]
    await nextTick()
    expect(host.textContent).toBe('axaxaxax')
    state.character = 'b'
    await nextTick()
    expect(host.textContent).toBe('bbbb')
  })

  it('renders stars with characterRender', async () => {
    const onUnmount = vi.fn()
    const characterRender = vi.fn((origin: any, star: any) => star.index
      ? createNode(Wrap, undefined, { default: () => [origin, createNode(Heart, () => ({ onUnmount }))] })
      : origin)
    const { host, state } = mountVapor(Rate, { count: 2, value: 1, characterRender })
    const root = host.querySelector('ul')!
    const stars = getStars(root)
    expect(root.querySelector('.wrap > li')).toBe(stars[1])
    // The star follows its value without another call
    state.value = 2
    await nextTick()
    expect(getStars(root)).toEqual(stars)
    expect(getLevels(root)).toBe('1 1')
    expect(characterRender).toHaveBeenCalledTimes(2)

    state.characterRender = undefined
    await nextTick()
    expect(root.querySelector('.wrap')).toBeNull()
    expect(onUnmount).toHaveBeenCalledTimes(1)
    expect(getLevels(root)).toBe('1 1')
  })
})
