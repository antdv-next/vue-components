import { config, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createCommentVNode, defineComponent, Fragment, h, nextTick, shallowRef, Transition } from 'vue'
import { getDOM } from '../../src/Dom/findDOMNode'
import SlotRoot from '../../src/SlotRoot'
import Forward from './Forward.vue'
import ForwardedRoots from './ForwardedRoots.vue'
import NestedHost from './NestedHost.vue'
import RootsHost from './RootsHost.vue'
import ScopedHost from './ScopedHost.vue'
import SeveralHost from './SeveralHost.vue'
import TargetHost from './TargetHost.vue'
import TransitionHost from './TransitionHost.vue'
import TwoRootsHost from './TwoRootsHost.vue'

// Stubbed by default, in the Virtual DOM only
config.global.stubs = { transition: false }

const cleanups: (() => void)[] = []
afterEach(() => cleanups.splice(0).forEach(fn => fn()))

function mountHost(Host: any, props: Record<string, any>) {
  const calls: { tag?: string, key: PropertyKey, exposed?: any }[] = []
  const onRoot = (root: any, key: PropertyKey, exposed?: any) =>
    calls.push({ tag: root ? (getDOM(root) as Element).localName : undefined, key, exposed: exposed?.hello })
  const wrapper = mount(Host, { props: { onRoot, ...props }, attachTo: document.body })
  cleanups.push(() => wrapper.unmount())
  return { wrapper, calls }
}

describe('slotRoot', () => {
  it('does not report teleported content', async () => {
    const { wrapper, calls } = mountHost(RootsHost, { kind: 'teleport' })
    await nextTick()
    expect(document.querySelector('.teleported')).toBeTruthy()
    expect(calls).toEqual([{ tag: 'b', key: 0, exposed: undefined }])
    await wrapper.setProps({ kind: 'none' })
    expect(calls.slice(1)).toEqual([{ tag: undefined, key: 0, exposed: undefined }])
  })

  it('gives what a component exposes', () => {
    const { calls } = mountHost(RootsHost, { kind: 'component' })
    expect(calls).toEqual([expect.objectContaining({ tag: 'em', exposed: 'child' })])
  })
})

describe('slotRoot with several roots', () => {
  function collectRoots() {
    const roots = new Map<PropertyKey, any>()
    return {
      elements: () => [...roots.values()].map(root => getDOM(root) as Element),
      tags: () => [...roots.values()].map(root => (getDOM(root) as Element).localName).sort().join(''),
      onRoot: (root: any, key: PropertyKey) => root ? roots.set(key, root) : roots.delete(key),
    }
  }

  it('tells them apart whether they are in a condition or not', async () => {
    const { tags, onRoot } = collectRoots()
    const { wrapper } = mountHost(TwoRootsHost, { first: true, last: true, onRoot })
    expect(tags()).toBe('biu')
    for (const [first, last, expected] of [[false, true, 'bu'], [false, false, 'b'], [true, false, 'bi'], [true, true, 'biu']] as const) {
      await wrapper.setProps({ first, last })
      expect(tags()).toBe(expected)
    }
  })

  it('tells conditions of different templates apart', async () => {
    const { tags, onRoot } = collectRoots()
    const second = shallowRef(true)
    const slots = { default: () => second.value ? h('u', { key: 0 }) : createCommentVNode('') }
    const wrapper = mount(ForwardedRoots, { props: { first: true, onRoot }, slots })
    expect(tags()).toBe('iu')
    for (const [first, next, expected] of [[false, true, 'u'], [true, true, 'iu'], [true, false, 'i'], [false, false, ''], [true, true, 'iu']] as const) {
      second.value = next
      await wrapper.setProps({ first })
      expect(tags()).toBe(expected)
    }
  })

  // `#` marks a key
  it.each([
    ['one before others goes', ['p', 'i', 'b'], ['p', 'b']],
    ['they get other positions', ['i', 'b'], ['u', 'i']],
    ['the first goes', ['i', 'b', 'u'], ['b', 'u']],
    ['some have keys', ['i#a', 'u', 'b'], ['i#a', 'b']],
    ['keys change places', ['i#a', 'b#b', 'u'], ['u', 'b#b', 'i#a']],
  ])('knows the ones of a render function when %s', async (_, from, to) => {
    const { elements, onRoot } = collectRoots()
    const current = shallowRef(from)
    const render = () => current.value.map((item) => {
      const [tag, key] = item.split('#')
      return h(tag!, { key })
    })
    const wrapper = mount(defineComponent(() => () => h('div', [h(SlotRoot as any, { onRoot }, render)])))
    for (const list of [from, to, from]) {
      current.value = list
      await nextTick()
      expect(new Set(elements())).toEqual(new Set(wrapper.element.children))
      expect(elements()).toHaveLength(list.length)
    }
    wrapper.unmount()
    expect(elements()).toEqual([])
  })
})

describe('slotTarget', () => {
  const button = (wrapper: any) => wrapper.element.querySelector('button') as HTMLButtonElement

  it('merges class, style and listeners, and follows both sides', async () => {
    const order: string[] = []
    const { wrapper } = mountHost(TargetHost, {
      kind: 'button',
      own: 'own',
      onOwnClick: () => order.push('own'),
      bind: { 'class': 'open', 'style': { top: '1px' }, 'aria-expanded': true, 'onClick': () => order.push('bind') },
    })
    const el = button(wrapper)
    expect(el.className).toBe('own open')
    expect(el.style.color).toBe('red')
    expect(el.style.top).toBe('1px')
    expect(el.getAttribute('aria-expanded')).toBe('true')
    el.click()
    expect(order).toEqual(['own', 'bind'])

    await wrapper.setProps({ own: 'next' })
    expect(el.className).toBe('next open')
    await wrapper.setProps({ bind: { 'aria-expanded': false } })
    expect(button(wrapper)).toBe(el)
    expect(el.className).toBe('next')
    expect(el.style.color).toBe('red')
    expect(el.style.top).toBe('')
    expect(el.getAttribute('aria-expanded')).toBe('false')
    el.click()
    expect(order).toEqual(['own', 'bind', 'own'])
  })

  it('passes attributes that a Transition would take as its props', () => {
    const { wrapper } = mountHost(TargetHost, { kind: 'button', bind: { name: 'n', type: 'submit', mode: 'm' } })
    expect(button(wrapper).getAttribute('name')).toBe('n')
    expect(button(wrapper).type).toBe('submit')
    expect(button(wrapper).getAttribute('mode')).toBe('m')
  })

  it('reaches what a component binds its attributes to', () => {
    const onFocus = vi.fn()
    const { wrapper } = mountHost(TargetHost, { kind: 'input', bind: { onFocus, id: 'x' } })
    const input = wrapper.element.querySelector('input')!
    input.dispatchEvent(new FocusEvent('focus'))
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(input.id).toBe('x')
    expect(wrapper.element.querySelector('.wrapper')!.id).toBe('')
  })

  it('follows a replaced child, and one that replaces its own root', async () => {
    const { wrapper, calls } = mountHost(TargetHost, { kind: 'button', bind: { class: 'open' } })
    const steps = [{ kind: 'i' }, { kind: 'component' }, { tag: 'strong' }, { kind: 'none' }]
    const classes: (string | undefined)[] = []
    for (const step of steps) {
      await wrapper.setProps(step)
      classes.push(wrapper.element.querySelector('.open')?.className)
    }
    expect(classes).toEqual(['open', 'child open', 'child open', undefined])
    const current = calls.filter(call => call.tag)
    expect(current.map(call => call.tag).filter((tag, i, all) => tag !== all[i - 1])).toEqual(expect.arrayContaining(['button', 'i', 'em']))
    expect(calls.at(-1)!.tag).toBeUndefined()
  })

  it('gives what a component exposes', () => {
    const { calls } = mountHost(TargetHost, { kind: 'component' })
    expect(calls).toEqual([{ tag: 'em', key: 0, exposed: 'child' }])
  })

  it('leaves text alone', () => {
    const onRoot = vi.fn()
    expect(mountHost(SeveralHost, { kind: 'text', onRoot }).wrapper.text()).toBe('text')
    expect(onRoot).not.toHaveBeenCalled()
    expect(mountHost(SeveralHost, { kind: 'p', onRoot }).wrapper.element.querySelector('p')!.className).toBe('open')
    expect(onRoot).toHaveBeenCalledTimes(1)
  })

  it('keeps the scope id of the content', () => {
    const { wrapper } = mountHost(ScopedHost, {})
    const scopeId = (el: Element) => el.getAttributeNames().find(name => /^data-v-[^-]+$/.test(name))
    expect(scopeId(wrapper.element.querySelector('p')!)).toBeTruthy()
    expect(scopeId(wrapper.element.querySelector('p')!)).toBe(scopeId(wrapper.element))
  })

  it.each(['if', 'show'])('lets a Transition around it animate the child with v-%s', async (mode) => {
    const log: string[] = []
    const pending: (() => void)[] = []
    const record = (name: string) => (el: Element, done: () => void) => {
      log.push(`${name} ${el.className}`)
      pending.push(done)
    }
    const { wrapper } = mountHost(TransitionHost, { mode, show: false, onEnter: record('enter'), onLeave: record('leave') })
    const child = () => wrapper.element.querySelector('.own') as HTMLElement | null
    for (let i = 0; i < 2; i++) {
      log.length = 0
      await wrapper.setProps({ show: true })
      expect(log).toEqual(['enter own open'])
      pending.splice(0).forEach(done => done())
      expect(child()!.style.display).toBe('')

      await wrapper.setProps({ show: false })
      expect(log).toEqual(['enter own open', 'leave own open'])
      expect(child()).toBeTruthy()
      expect(child()!.style.display).toBe('')
      pending.splice(0).forEach(done => done())
      await nextTick()
      expect(mode === 'if' ? child() : child()!.style.display).toBe(mode === 'if' ? null : 'none')
    }
  })

  it('stops reporting once a Transition removes it', async () => {
    const { wrapper, calls } = mountHost(TransitionHost, { mode: 'if', show: true, onEnter: (_: any, done: any) => done(), onLeave: (_: any, done: any) => done() })
    await wrapper.setProps({ tag: 'b' })
    expect(calls.filter(call => call.tag).map(call => call.tag)).toEqual(['p', 'b'])
    expect(wrapper.element.querySelector('b')!.className).toBe('own open')
    await wrapper.setProps({ show: false })
    expect(calls.at(-1)!.tag).toBeUndefined()
    expect(wrapper.element.querySelector('b')).toBeNull()
  })

  it.each(['direct', 'component'])('passes on what an outer target adds (%s)', async (kind) => {
    const order: string[] = []
    const { wrapper } = mountHost(NestedHost, {
      kind,
      inner: { class: 'inner', title: 'inner', onClick: () => order.push('inner') },
      outer: { 'class': 'outer', 'title': 'outer', 'aria-expanded': true, 'onClick': () => order.push('outer') },
    })
    const el = button(wrapper)
    expect(el.className).toBe('own inner outer')
    expect(el.title).toBe('outer')
    expect(el.getAttribute('aria-expanded')).toBe('true')
    el.click()
    expect(order).toEqual(['inner', 'outer'])
    await wrapper.setProps({ outer: {} })
    expect(el.className).toBe('own inner')
    el.click()
    expect(order).toEqual(['inner', 'outer', 'inner'])
  })

  const child = (...props: any[]) => h('button', { class: 'own' }, ...props)
  const outerClick = vi.fn()
  it.each<[string, (bind: any) => any]>([
    ['a Transition', bind => h(Transition, null, { default: () => h(Forward, { bind }, { default: () => child() }) })],
    ['another target', bind => h(Forward, { bind: { id: 'outer', onClick: outerClick } }, { default: () => h(Forward, { bind }, { default: () => child() }) })],
    ['a Transition, with a fragment', bind => h(Transition, null, { default: () => h(Forward, { bind }, { default: () => [createCommentVNode('x'), h(Fragment, null, [child()])] }) })],
  ])('reaches the child of a render function in %s', async (name, render) => {
    outerClick.mockClear()
    const onClick = vi.fn()
    const bind = shallowRef<any>({ class: 'open', onClick })
    const tick = shallowRef(0)
    const wrapper = mount(defineComponent(() => () => h('div', { 'data-tick': tick.value }, [render(bind.value)])), { attachTo: document.body })
    cleanups.push(() => wrapper.unmount())
    const el = button(wrapper)
    expect(el.className).toBe('own open')
    tick.value++
    await nextTick()
    button(wrapper).click()
    expect(onClick).toHaveBeenCalledTimes(1)
    if (name === 'another target') {
      expect(el.id).toBe('outer')
      expect(outerClick).toHaveBeenCalledTimes(1)
    }
    bind.value = { class: 'closed' }
    await nextTick()
    expect(button(wrapper)).toBe(el)
    expect(el.className).toBe('own closed')
    el.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('is animated by the Transition of a render function', async () => {
    const show = shallowRef(true)
    const log: string[] = []
    const hook = (name: string) => (el: Element, done: () => void) => {
      log.push(`${name} ${el.className}`)
      done()
    }
    const wrapper = mount(defineComponent(() => () => h('div', [
      h(Transition, { css: false, onEnter: hook('enter'), onLeave: hook('leave') }, {
        default: () => show.value ? h(Forward, { bind: { class: 'open' } }, { default: () => child() }) : undefined,
      }),
    ])), { attachTo: document.body })
    cleanups.push(() => wrapper.unmount())
    show.value = false
    await nextTick()
    expect(button(wrapper)).toBeNull()
    show.value = true
    await nextTick()
    expect(button(wrapper).className).toBe('own open')
    expect(log).toEqual(['leave own open', 'enter own open'])
  })
})
