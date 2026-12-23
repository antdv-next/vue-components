import { afterEach, describe, expect, it, vi } from 'vitest'
import { createComponent, createDynamicComponent, createVaporApp, defineComponent, defineVaporComponent, h, nextTick, renderEffect, shallowReactive, shallowRef, vaporInteropPlugin } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import createNode from '../../src/createNode'
import { addProps } from '../../src/createNode.vapor'
import SlotTarget from '../../src/SlotTarget'
import { resetWarned } from '../../src/warning'
import Child from '../dual/Child.vue'
import DefaultNodeHost from '../dual/DefaultNodeHost.vue'
import NodeHost from '../dual/NodeHost.vue'
import RootsHost from '../dual/RootsHost.vue'
import TargetHost from '../dual/TargetHost.vue'
import Declares from './Declares.vue'
import EmitsClick from './EmitsClick.vue'
import InElement from './InElement.vue'
import NodeHolder from './NodeHolder.vue'
import OddRoots from './OddRoots.vue'
import OutInHost from './OutInHost.vue'
import OwnAttrs from './OwnAttrs.vue'
import RootsWrap from './RootsWrap.vue'
import SlotReader from './SlotReader.vue'

describe('util in a plain Vapor app', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    resetWarned()
  })

  it('renders DOM nodes, components and lists, and unmounts what a function made', async () => {
    let alive = 0
    const element = document.createElement('b')
    const { host, state } = mountVapor(NodeHost, { node: element, show: true, args: [] })
    expect(host.querySelector('b')).toBe(element)
    state.node = () => ['x', createNode(Child, () => ({ label: 'c', onLife: (change: number) => alive += change }))]
    await nextTick()
    expect(host.textContent).toBe('xc0')
    expect(alive).toBe(1)
    state.node = 'text'
    await nextTick()
    expect(host.textContent).toBe('text')
    expect(alive).toBe(0)
  })

  it('hands a default node to a render function', async () => {
    const { host, state } = mountVapor(DefaultNodeHost, {
      label: 'a',
      onLife: undefined,
      itemRender: (node: any) => {
        const box = document.createElement('section')
        box.append(node.block?.nodes ?? node.block)
        return box
      },
    })
    expect(host.querySelector('section')!.textContent).toBe('a0')
    state.label = 'b'
    await nextTick()
    expect(host.querySelector('section')!.textContent).toBe('b0')
  })

  it('reports roots without teleported content, with what they expose', async () => {
    const onRoot = vi.fn()
    const { host, state } = mountVapor(RootsHost, { kind: 'teleport', tag: undefined, onRoot })
    expect(onRoot.mock.calls).toEqual([[host.querySelector('b'), 0, undefined]])
    state.kind = 'component'
    await nextTick()
    expect(onRoot).toHaveBeenLastCalledWith(host.querySelector('em'), 0, expect.objectContaining({ hello: 'child' }))
    state.tag = 'strong'
    await nextTick()
    expect(onRoot).toHaveBeenLastCalledWith(host.querySelector('strong'), 0, expect.objectContaining({ hello: 'child' }))
  })

  // Nothing updates then that a component could notice
  it('reports what a Transition renders once the former child has left', async () => {
    const onRoot = vi.fn()
    let finish!: () => void
    const { host, state } = mountVapor(OutInHost, { show: true, onRoot, onLeave: (_: any, done: any) => finish = done })
    state.show = false
    await nextTick()
    expect(host.querySelector('b')).toBeNull()
    finish()
    await nextTick()
    expect(host.querySelector('b')).toBeTruthy()
    expect(onRoot).toHaveBeenLastCalledWith(host.querySelector('b'), 0, undefined)
  })

  it('binds props to the child of a slot', async () => {
    const onClick = vi.fn()
    const { host, state } = mountVapor(TargetHost, {
      kind: 'button',
      tag: undefined,
      own: 'own',
      bind: { class: 'open', type: 'submit', onClick },
      onRoot: undefined,
      onOwnClick: undefined,
    })
    const button = host.querySelector('button')!
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect([button.className, button.type]).toEqual(['own open', 'submit'])
    state.bind = { class: 'closed' }
    await nextTick()
    expect(button.className).toBe('own closed')
    state.kind = 'component'
    await nextTick()
    expect(host.querySelector('em')!.className).toBe('child closed')
  })

  describe('props for a component that was made before its slot runs', () => {
    const mountMade = (options: { child?: Record<string, any>, viaFunction?: boolean, nested?: boolean }) => {
      const child = shallowReactive<Record<string, any>>({ ...options.child })
      const target = shallowReactive<Record<string, any>>({ bind: { class: 'a', title: 't' } })
      const result = mountVapor(defineVaporComponent(() => {
        const Nested = defineVaporComponent(() => createNode(Child, () => ({ ...child })))
        const made = createNode(options.nested ? Nested : Child, () => options.nested ? {} : { ...child })
        const content = options.viaFunction
          ? () => createNode(NodeHost, () => ({ node: () => made }))
          : () => made
        return createNode(SlotTarget, () => ({ ...target }), { default: content })
      }))
      return { ...result, child, target, em: () => result.host.querySelector<HTMLElement>('.child')! }
    }

    it.each([{}, { nested: true }])('binds and updates them %o', async (options) => {
      const onClick = vi.fn()
      const { target, em } = mountMade(options)
      const el = em()
      expect([el.className, el.title]).toEqual(['child a', 't'])
      target.bind = { class: 'b', onClick }
      await nextTick()
      expect(em()).toBe(el)
      expect([el.className, el.hasAttribute('title')]).toEqual(['child b', false])
      el.click()
      await nextTick()
      expect(onClick).toHaveBeenCalledTimes(1)
      // Its own listener as well
      expect(el.textContent).toBe('1')
    })

    it('keeps the ones it has itself, and follows a new root', async () => {
      const { child, target, em } = mountMade({ child: { class: 'mine', id: 'x' } })
      expect([em().className, em().id, em().title]).toEqual(['child mine a', 'x', 't'])
      child.class = 'other'
      await nextTick()
      expect(em().className).toBe('child other a')
      child.tag = 'strong'
      await nextTick()
      expect(em().localName).toBe('strong')
      expect([em().className, em().id, em().title]).toEqual(['child other a', 'x', 't'])
      target.bind = { class: 'b' }
      await nextTick()
      expect([em().className, em().id, em().title]).toEqual(['child other b', 'x', ''])
    })

    it('is there in the setup of one that a function in the slot makes', async () => {
      const onLife = vi.fn()
      const bind = shallowRef<Record<string, any>>({ class: 'a', label: 'L', onLife })
      const tag = shallowRef('em')
      const { host } = mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: bind.value }), {
        default: () => createDynamicComponent(() => {
          const current = tag.value
          return createNode(Child, () => ({ tag: current }))
        }),
      })))
      const el = () => host.querySelector<HTMLElement>('.child')!
      expect([el().className, el().textContent]).toEqual(['child a', 'L0'])
      expect(onLife.mock.calls).toEqual([[1]])
      tag.value = 'strong'
      await nextTick()
      expect([el().localName, el().className, el().textContent]).toEqual(['strong', 'child a', 'L'])
      expect(onLife.mock.calls).toEqual([[1], [-1], [1]])
      bind.value = { label: 'M' }
      await nextTick()
      expect([el().className, el().textContent]).toEqual(['child', 'M'])
    })

    it.each([true, false])('reaches a component of the Virtual DOM, made ahead: %s', async (ahead) => {
      const onClick = vi.fn()
      const bind = shallowRef<Record<string, any>>({ class: 'a', onClick })
      const VdomChild = defineComponent(() => () => h('i', { class: 'own' }, 'x'))
      const host = document.createElement('div')
      const app = createVaporApp(defineVaporComponent(() => {
        const made = ahead ? createNode(VdomChild) : undefined
        return createNode(SlotTarget, () => ({ bind: bind.value }), { default: () => made ?? createNode(VdomChild) })
      }))
      app.use(vaporInteropPlugin).mount(host)
      await nextTick()
      const el = host.querySelector('i')!
      expect(el.className).toBe('own a')
      el.click()
      expect(onClick).toHaveBeenCalledTimes(1)
      bind.value = { class: 'b' }
      await nextTick()
      expect(el.className).toBe('own b')
      app.unmount()
    })

    it('can be taken away while something renders', async () => {
      const node = createNode(Child)
      const count = shallowRef(0)
      const run = vi.fn()
      mountVapor(defineVaporComponent(() => {
        renderEffect(() => {
          run(count.value)
          addProps(node, () => ({ class: 'a' }))!()
        })
        return node
      }))
      await nextTick()
      expect(run).toHaveBeenCalledTimes(1)
      count.value += 1
      await nextTick()
      expect(run).toHaveBeenCalledTimes(2)
    })

    it('binds them only to the outer one, when a function in the slot puts one into another', async () => {
      const onClick = vi.fn()
      const bind = shallowRef<Record<string, any>>({ class: 'a', onClick })
      const { host } = mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: bind.value }), {
        default: () => createDynamicComponent(() => {
          const inner = createNode(Child)
          return createNode(RootsWrap, () => ({ id: 'x' }), { default: () => inner })
        }),
      })))
      await nextTick()
      const outer = host.querySelector<HTMLElement>('.roots')!
      const inner = host.querySelector<HTMLElement>('.child')!
      expect([outer.className, outer.id, inner.className]).toEqual(['roots a', 'x', 'child'])
      inner.click()
      expect(onClick).toHaveBeenCalledTimes(1)
      bind.value = { class: 'b' }
      await nextTick()
      expect([outer.className, inner.className]).toEqual(['roots b', 'child'])
      outer.click()
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['directly', (getNode: () => any) => createDynamicComponent(getNode)],
      ['by a component', (getNode: () => any) => createNode(NodeHolder, () => ({ node: getNode() }))],
    ])('binds them once to another one that takes its place, rendered %s', async (_, render) => {
      const onFirst = vi.fn()
      const onSecond = vi.fn()
      const second = shallowRef(false)
      const { host } = mountVapor(defineVaporComponent(() => {
        const nodes = [createNode(Child), createNode(Child, () => ({ tag: 'strong' }))]
        return createNode(SlotTarget, () => ({ bind: { class: 'a', onClick: [onFirst, onSecond] } }), {
          default: () => render(() => nodes[+second.value]),
        })
      }))
      const child = () => host.querySelector<HTMLElement>('.child')!
      expect(child().className).toBe('child a')
      second.value = true
      await nextTick()
      expect(child().localName).toBe('strong')
      expect(child().className).toBe('child a')
      child().click()
      expect(onFirst).toHaveBeenCalledTimes(1)
      expect(onSecond).toHaveBeenCalledTimes(1)
    })

    it('merges the ones of nested targets that were made as well', async () => {
      const onClick = vi.fn()
      const inner = shallowRef<any>({ class: 'in', title: 'in', onClick })
      const outer = shallowRef<any>({ class: 'out', title: 'out' })
      const { host } = mountVapor(defineVaporComponent(() => {
        const node = createNode(Child, () => ({ class: 'own' }))
        const target = createNode(SlotTarget, () => ({ bind: inner.value }), { default: () => node })
        return createNode(SlotTarget, () => ({ bind: outer.value }), { default: () => target })
      }))
      await nextTick()
      const el = host.querySelector<HTMLElement>('.child')!
      expect([el.className, el.title]).toEqual(['child own in out', 'out'])
      el.click()
      expect(onClick).toHaveBeenCalledTimes(1)
      inner.value = { class: 'in2', id: 'x' }
      await nextTick()
      expect([el.className, el.title, el.id]).toEqual(['child own in2 out', 'out', 'x'])
      outer.value = {}
      await nextTick()
      expect([el.className, el.title]).toEqual(['child own in2', ''])
    })

    it.each([true, false])('stay on top of what the component sets on its root itself, made ahead: %s', async (ahead) => {
      const bind = shallowRef<any>({ disabled: true, title: 'bound' })
      const own = shallowReactive({ locked: true, text: 'one' })
      const { host } = mountVapor(defineVaporComponent(() => {
        const make = () => createNode(OwnAttrs, () => ({ ...own }))
        const made = ahead ? make() : undefined
        return createNode(SlotTarget, () => ({ bind: bind.value }), { default: () => made ?? make() })
      }))
      const el = host.querySelector('input')!
      expect([el.disabled, el.title]).toEqual([true, 'bound'])
      Object.assign(own, { locked: false, text: 'two' })
      await nextTick()
      expect([el.disabled, el.title]).toEqual([true, 'bound'])
      bind.value = {}
      await nextTick()
      expect(el.disabled).toBe(false)
    })

    it('adds only class, style and listeners to a function without declared props', async () => {
      const text = shallowRef('L')
      const Fn = (props: any) => {
        const el = document.createElement('em')
        el.textContent = props.label
        return el
      }
      const { host } = mountVapor(defineVaporComponent(() => {
        const made = createNode(Fn, () => ({ label: text.value, data: { a: 1 }, class: 'own' }))
        return createNode(SlotTarget, () => ({ bind: { class: 'a' } }), { default: () => made })
      }))
      expect(host.innerHTML).toContain('<em class="own a">L</em>')
      text.value = 'M'
      await nextTick()
      expect(host.innerHTML).toContain('<em class="own a">L</em>')
    })

    it('passes all of them to an element that a function returns', async () => {
      const button = document.createElement('button')
      mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: { 'class': 'a', 'title': 't', 'aria-label': 'l' } }), {
        default: () => createNode(NodeHolder, () => ({ node: () => button })),
      })))
      await nextTick()
      expect([button.className, button.title, button.ariaLabel ?? button.getAttribute('aria-label')]).toEqual(['a', 't', 'l'])
    })

    it('does not give them to one that is made again inside an element', async () => {
      const onClick = vi.fn()
      const label = shallowRef('one')
      const { host } = mountVapor(InElement, {
        bind: { class: 'a', onClick },
        render: () => {
          const current = label.value
          return createNode(Child, () => ({ label: current }))
        },
      })
      const child = () => host.querySelector<HTMLElement>('.child')!
      await nextTick()
      expect([host.querySelector('section')!.className, child().className]).toEqual(['a', 'child'])
      label.value = 'two'
      await nextTick()
      expect([child().textContent, child().className]).toEqual(['two0', 'child'])
      child().click()
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it.each([true, false])('leaves out what the component above declares itself, node made in the slot: %s', async (inSlot) => {
      const onClick = vi.fn()
      const { host } = mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: { class: 'a', label: 'bound', onClick } }), {
        default: () => createDynamicComponent(() => {
          const make = () => createNode(Child, () => ({ label: 'own' }))
          const node = inSlot ? make() : make
          return createNode(Declares, () => ({ node }))
        }),
      })))
      await nextTick()
      const el = host.querySelector<HTMLElement>('.child')!
      expect([el.className, el.textContent]).toEqual(['child a', 'own0'])
      el.click()
      expect(onClick).not.toHaveBeenCalled()
    })

    it.each([
      // What a `v-if` that is false leaves, and in production the end of a `v-for`
      ['an empty fragment', () => ({ nodes: [], anchor: document.createComment('if') })],
      ['an empty text', () => document.createTextNode('')],
      ['a comment', () => document.createComment('')],
    ])('takes %s next to it for nothing', async (_, getNothing) => {
      const bind = shallowRef<any>({ class: 'a' })
      const { host } = mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: bind.value }), {
        default: () => [createNode(Child), getNothing()],
      })))
      await nextTick()
      expect(host.querySelector('.child')!.className).toBe('child a')
      bind.value = { class: 'b' }
      await nextTick()
      expect(host.querySelector('.child')!.className).toBe('child b')
    })

    it('leaves no attribute for a prop that the component declares', async () => {
      const bind = shallowRef<any>({ label: 'X' })
      const second = shallowRef(false)
      const { host } = mountVapor(defineVaporComponent(() => {
        const nodes = [createNode(Child), createNode(Child, () => ({ tag: 'strong' }))]
        return createNode(SlotTarget, () => ({ bind: bind.value }), {
          default: () => createDynamicComponent(() => nodes[+second.value]),
        })
      }))
      const child = () => host.querySelector<HTMLElement>('.child')!
      expect(child().hasAttribute('label')).toBe(false)
      await nextTick()
      expect([child().textContent, child().hasAttribute('label')]).toEqual(['X0', false])
      second.value = true
      await nextTick()
      expect([child().textContent, child().hasAttribute('label')]).toEqual(['X', false])
      bind.value = {}
      await nextTick()
      expect([child().textContent, child().hasAttribute('label')]).toEqual(['', false])
    })

    it.each([true, false])('does not mount custom content again when only they change, made ahead: %s', async (ahead) => {
      const onLife = vi.fn()
      const bind = shallowRef<any>({ class: 'a' })
      const { host } = mountVapor(defineVaporComponent(() => {
        const make = () => createNode(NodeHolder, () => ({ node: () => createNode(Child, () => ({ onLife })) }))
        const made = ahead ? make() : undefined
        return createNode(SlotTarget, () => ({ bind: bind.value }), { default: () => made ?? make() })
      }))
      await nextTick()
      const el = host.querySelector('.child')!
      expect(onLife.mock.calls).toEqual([[1]])
      bind.value = { class: 'b' }
      await nextTick()
      expect(host.querySelector('.child')).toBe(el)
      expect(el.className).toBe('child b')
      expect(onLife.mock.calls).toEqual([[1]])
    })

    it('adds a listener once when the new root ends in the Virtual DOM', async () => {
      const VdomChild = defineComponent(() => () => h('i', { class: 'own' }, 'x'))
      const onFirst = vi.fn()
      const onSecond = vi.fn()
      const bind = shallowRef<any>({ class: 'a', onClick: onFirst })
      const second = shallowRef(false)
      const host = document.createElement('div')
      const app = createVaporApp(defineVaporComponent(() => {
        const nodes = [createNode(Child), createNode(defineVaporComponent(() => createComponent(VdomChild, null, null, true)))]
        return createNode(SlotTarget, () => ({ bind: bind.value }), { default: () => createDynamicComponent(() => nodes[+second.value]) })
      }))
      app.use(vaporInteropPlugin).mount(host)
      await nextTick()
      second.value = true
      await nextTick()
      const el = host.querySelector('i')!
      expect(el.className).toBe('own a')
      el.click()
      expect(onFirst).toHaveBeenCalledTimes(1)
      bind.value = { onClick: onSecond }
      await nextTick()
      el.click()
      expect([onFirst.mock.calls.length, onSecond.mock.calls.length]).toEqual([1, 1])
      app.unmount()
    })

    it.each(['two', 'slot', 'teleport', 'list'])('leaves alone what Vue passes no attributes on to in a component: %s', async (kind) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onClick = vi.fn()
      const bind = shallowRef<any>({ class: 'a', title: 't', onClick })
      const { host } = mountVapor(defineVaporComponent(() => {
        const made = createNode(OddRoots, () => ({ kind, node: () => [createNode(Child)] }), { default: () => createNode(Child) })
        return createNode(SlotTarget, () => ({ bind: bind.value }), { default: () => made })
      }))
      await nextTick()
      const el = (kind === 'teleport' ? document.body : host).querySelector<HTMLElement>('.child')!
      expect([el.className, el.hasAttribute('title')]).toEqual(['child', false])
      el.click()
      expect(onClick).not.toHaveBeenCalled()
      expect(error).toHaveBeenCalledWith(expect.stringContaining('several roots'))
      bind.value = {}
      await nextTick()
      expect(el.className).toBe('child')
      expect(warn.mock.calls.filter(([message]) => !String(message).includes('Extraneous'))).toEqual([])
    })

    it('leaves out a listener for once of an event that the component declares', async () => {
      const onClickOnce = vi.fn()
      const { host } = mountVapor(defineVaporComponent(() => {
        const made = createNode(EmitsClick)
        return createNode(SlotTarget, () => ({ bind: { onClickOnce } }), { default: () => made })
      }))
      await nextTick()
      host.querySelector<HTMLElement>('.root')!.click()
      expect(onClickOnce).not.toHaveBeenCalled()
      host.querySelector<HTMLElement>('.emit')!.click()
      expect(onClickOnce).toHaveBeenCalledTimes(1)
    })

    it('leaves out the listener for v-model of a prop that the component above has', async () => {
      const onUpdate = vi.fn()
      const Above = Object.assign(() => createNode(EmitsClick, () => ({ class: 'own' })), { __vapor: true, props: ['value'] })
      const { host } = mountVapor(defineVaporComponent(() => createNode(SlotTarget, () => ({ bind: { 'value': 1, 'class': 'a', 'onUpdate:value': onUpdate } }), {
        default: () => createNode(Above),
      })))
      await nextTick()
      expect(host.querySelector('.root')!.className).toBe('root own a')
      host.querySelector<HTMLElement>('.update')!.click()
      expect(onUpdate).not.toHaveBeenCalled()
    })

    it('tells when there is more than one root to take them', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const Two = defineVaporComponent(() => [document.createElement('i'), document.createElement('b')])
      mountVapor(defineVaporComponent(() => {
        const made = createNode(Two)
        return createNode(SlotTarget, () => ({ bind: { class: 'a' } }), { default: () => made })
      }))
      expect(error).toHaveBeenCalledWith(expect.stringContaining('several roots'))

      resetWarned()
      error.mockClear()
      mountVapor(defineVaporComponent(() => {
        const made = createNode(Two)
        return createNode(SlotTarget, () => ({ onRoot: () => {} }), { default: () => made })
      }))
      expect(error).not.toHaveBeenCalled()
    })

    it('leaves out the ones of a component that only holds it', async () => {
      const { em } = mountMade({ viaFunction: true })
      expect(em().className).toBe('child')
      expect(em().closest('div')!.className).toBe('a')
    })
  })

  it('has no data from children, and says so', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { host } = mountVapor(SlotReader, { label: 'n' })
    expect(host.textContent).toBe('n0')
    expect(error).not.toHaveBeenCalled()
    mountVapor(SlotReader, { label: 'n' }, { default: () => document.createElement('i') })
    expect(error).toHaveBeenCalledWith(expect.stringContaining('cannot be read as data in Vapor'))
  })
})
