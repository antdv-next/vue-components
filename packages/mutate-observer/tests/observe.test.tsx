import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, createVNode, defineComponent, Fragment, h, nextTick, reactive, ref, shallowRef } from 'vue'
import MutateObserver, { useMutateObserver } from '../src'
import Host from './Host.vue'

const cleanups: (() => void)[] = []
afterEach(() => cleanups.splice(0).forEach(fn => fn()))

/** The records arrive in a microtask after the update. */
async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function render(content: () => any) {
  const wrapper = mount(defineComponent(() => content), { attachTo: document.body })
  cleanups.push(() => wrapper.unmount())
  return wrapper
}

async function renderHost(props: Record<string, any>) {
  const onMutate = vi.fn()
  const state = reactive<Record<string, any>>({ kind: 'p', title: 'a', onMutate, ...props })
  const host = ref()
  const wrapper = render(() => <Host ref={host} {...state as any} />)
  await flush()
  return { wrapper, state, onMutate, host }
}

/** What was reported since the last call: the name of the attribute, or of the kind of change. */
function takeRecords(onMutate: ReturnType<typeof vi.fn>) {
  const records = onMutate.mock.calls.flatMap(([mutations]) => mutations as MutationRecord[])
  onMutate.mockClear()
  return records.map(({ target, type, attributeName }) => `${(target as Element).localName} ${attributeName ?? type}`)
}

describe('mutate observer', () => {
  it('reports style, class and children of the whole subtree', async () => {
    const { wrapper, state, onMutate } = await renderHost({})
    expect(onMutate).not.toHaveBeenCalled()
    state.title = 'b'
    await flush()
    expect(onMutate).toHaveBeenCalledTimes(1)
    expect(onMutate.mock.calls[0][1]).toBeInstanceOf(MutationObserver)
    // Not the title
    expect(takeRecords(onMutate).sort()).toEqual(['i class', 'p class'])

    const p = wrapper.element.parentElement!.querySelector('p')!
    p.querySelector('i')!.append('text')
    p.style.color = 'red'
    await flush()
    expect(takeRecords(onMutate)).toEqual(['i childList', 'p style'])
  })

  it('uses the options, also when they change', async () => {
    const { state, onMutate } = await renderHost({ options: { attributeFilter: ['title'] } })
    state.title = 'b'
    await flush()
    expect(takeRecords(onMutate)).toEqual(['p title'])
    state.options = { attributes: true }
    await flush()
    state.title = 'c'
    await flush()
    expect(takeRecords(onMutate).sort()).toEqual(['p class', 'p title'])
    state.options = undefined
    await flush()
    state.title = 'd'
    await flush()
    expect(takeRecords(onMutate).sort()).toEqual(['i class', 'p class'])
  })

  it('calls the latest onMutate and needs none', async () => {
    const { state, onMutate } = await renderHost({})
    const next = vi.fn()
    state.onMutate = next
    state.title = 'b'
    await flush()
    expect(onMutate).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledTimes(1)
    state.onMutate = undefined
    state.title = 'c'
    await flush()
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('follows the child', async () => {
    const { wrapper, state, onMutate } = await renderHost({})
    const parent = wrapper.element.parentElement!
    const p = parent.querySelector('p')!
    state.kind = 'b'
    await flush()
    p.className = 'gone'
    parent.querySelector('b')!.className = 'x'
    await flush()
    expect(takeRecords(onMutate)).toEqual(['b class'])

    state.kind = 'component'
    await flush()
    state.title = 'z'
    await flush()
    expect(parent.querySelector('u')!.className).toBe('child z')
    expect(takeRecords(onMutate)).toEqual(['u class'])

    state.kind = 'none'
    await flush()
    expect(parent.querySelector('p, b, u')).toBeNull()
    state.kind = 'p'
    await flush()
    state.title = 'y'
    await flush()
    expect(takeRecords(onMutate).sort()).toEqual(['i class', 'p class'])
  })

  it('stops after unmounting', async () => {
    const { wrapper, onMutate, host } = await renderHost({})
    const p = host.value.child as HTMLElement
    expect(p.localName).toBe('p')
    wrapper.unmount()
    cleanups.length = 0
    p.className = 'x'
    await flush()
    expect(onMutate).not.toHaveBeenCalled()
  })

  it('observes what components of a render function render', async () => {
    const onMutate = vi.fn()
    const title = ref('a')
    const own = ref<any>()
    const Fragmented = defineComponent({ inheritAttrs: false, setup: (_, { attrs }) => () => createVNode(Fragment, null, [<em class={attrs.class} />, <s />]) })
    const Exposing = defineComponent({
      inheritAttrs: false,
      setup(_, { attrs, expose }) {
        // Not there yet when the ref of the parent is set
        const el = ref()
        expose({ $el: el })
        return () => <div><q ref={el} class={attrs.class} /></div>
      },
    })
    const kind = shallowRef<any>('p')
    const wrapper = render(() => <div><MutateObserver onMutate={onMutate}>{h(kind.value, { ref: own, class: title.value })}</MutateObserver></div>)
    for (const [value, name] of [['p', 'p'], [Fragmented, 'em'], [Exposing, 'q']] as const) {
      kind.value = value
      await flush()
      takeRecords(onMutate)
      title.value += 'x'
      await flush()
      expect(wrapper.find(name).classes()).toEqual([title.value])
      expect(takeRecords(onMutate)).toEqual([`${name} class`])
      // The ref of the parent is kept
      expect(own.value).toBeTruthy()
    }

    const mounted = render(() => <MutateObserver onMutate={onMutate}><Exposing /></MutateObserver>)
    await flush()
    mounted.find('q').element.className = 'changed'
    await flush()
    expect(takeRecords(onMutate)).toEqual(['q class'])
  })

  it('renders the child only', () => {
    const wrapper = render(() => <div><MutateObserver><p>text</p></MutateObserver></div>)
    expect(wrapper.element.innerHTML.replace(/<!--.*?-->/g, '')).toBe('<p>text</p>')
  })

  it('observes every child, although one is expected', async () => {
    const onMutate = vi.fn()
    const title = ref('a')
    const children = () => [<p class={title.value} />, <b class={title.value} />]
    render(() => <div><MutateObserver onMutate={onMutate}>{children()}</MutateObserver></div>)
    await flush()
    title.value = 'b'
    await flush()
    expect(takeRecords(onMutate)).toEqual(['p class', 'b class'])
  })

  it('needs a child', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    cleanups.push(() => error.mockRestore())
    const wrapper = render(() => <div><MutateObserver /></div>)
    expect(wrapper.element.childElementCount).toBe(0)
    expect(error).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledWith('MutationObserver need children props')
  })
})

describe('useMutateObserver', () => {
  it('observes an element, a list or nothing', async () => {
    const callback = vi.fn()
    const [a, b] = ['a', 'b'].map(tag => document.createElement(tag))
    const target = shallowRef<any>(null)
    const options = ref<MutationObserverInit>()
    const wrapper = mount(defineComponent(() => {
      useMutateObserver(target, callback, computed(() => options.value))
      return () => null
    }))
    const touch = async () => {
      a.className += 'x'
      b.title += 'x'
      b.className += 'x'
      await flush()
      return takeRecords(callback)
    }
    expect(await touch()).toEqual([])
    target.value = a
    await flush()
    expect(await touch()).toEqual(['a class'])
    target.value = [a, b]
    await flush()
    expect(await touch()).toEqual(['a class', 'b class'])
    options.value = { attributeFilter: ['title'] }
    await flush()
    expect(await touch()).toEqual(['b title'])
    wrapper.unmount()
    expect(await touch()).toEqual([])
  })
})
