// @vitest-environment jsdom

import ResizeObserver from '@v-c/resize-observer'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, markRaw, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import Overflow, { OverflowContextProvider } from '../src'
import { flushOverflow, getExtra, getItems, getVisible, resize } from './util'

interface ItemType {
  key: string
  label: string
}

const isVapor = !!(Overflow as any).__vapor

function createData(...labels: string[]): ItemType[] {
  return labels.map(label => ({ key: label.toLowerCase(), label }))
}

const renderItem = (item: ItemType) => item.label
const getTexts = (elements: Element[]) => elements.map(element => element.textContent)

let wrapper: ReturnType<typeof mount>

function render(getNode: () => any) {
  wrapper = mount(defineComponent(() => getNode), { attachTo: document.body })
  return wrapper.element.parentElement!.querySelector<HTMLElement>('.vc-overflow')!
}

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

describe('overflow', () => {
  describe('root', () => {
    it('renders the items, the default slot and the attributes', () => {
      const onClick = vi.fn()
      const root = render(() => (
        <Overflow
          component="ul"
          class={['a', { b: true }]}
          style={{ color: 'red' }}
          id="root"
          data-x="1"
          onClick={onClick}
          data={createData('A', 'B')}
          renderItem={renderItem}
        >
          <i class="extra" />
        </Overflow>
      ))
      expect(root.tagName).toBe('UL')
      expect(root.className).toBe('vc-overflow a b')
      expect(root.style.color).toBe('red')
      expect(root.id).toBe('root')
      expect(root.dataset.x).toBe('1')
      expect(getTexts(getItems(root))).toEqual(['A', 'B'])
      expect(getExtra(root, 'rest')).toBeNull()
      expect(root.lastElementChild!.className).toBe('extra')

      const [item] = getItems(root)
      expect(item.tagName).toBe('DIV')
      expect(item.style.opacity).toBe('1')
      expect(item.style.order).toBe('')

      root.click()
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('renders a component as the root', () => {
      const Root = defineComponent((_, { slots }) => () => <section class="own">{slots.default?.()}</section>)
      const root = render(() => <Overflow component={Root} data={createData('A')} renderItem={renderItem} />)
      expect(root.tagName).toBe('SECTION')
      expect(root.className).toBe('own vc-overflow')
      expect(root.textContent).toBe('A')
    })

    it('uses the prefix class', () => {
      wrapper = mount(Overflow, { props: { prefixCls: 'my', data: createData('A', 'B'), renderItem, maxCount: 1 } })
      expect(wrapper.find('.my > .my-item').text()).toBe('A')
      expect(wrapper.find('.my-item.my-item-rest').text()).toBe('+ 1 ...')
      expect(wrapper.find('.vc-overflow').exists()).toBe(false)
    })

    it('keeps the item class and style away with INVALIDATE', () => {
      wrapper = mount(Overflow, {
        props: { data: createData('A', 'B'), renderItem, maxCount: (Overflow as any).INVALIDATE, component: 'ul', itemComponent: 'li' },
      })
      const ul = wrapper.find('ul').element
      expect(ul.className).toBe('')
      expect(Array.from(ul.children, li => [li.tagName, li.className, li.getAttribute('style') || ''])).toEqual([
        ['LI', '', ''],
        ['LI', '', ''],
      ])
    })

    it('has its element reachable from a ref', () => {
      const el = ref()
      const root = render(() => <div><Overflow ref={el} data={createData('A')} renderItem={renderItem} /></div>)
      expect(el.value.$el ?? el.value.nativeElement).toBe(root)
    })
  })

  describe('items', () => {
    it('follows the data and keeps the element of a key', async () => {
      const data = ref(createData('A', 'B', 'C'))
      const root = render(() => <Overflow data={data.value} itemKey="key" renderItem={renderItem} />)
      const [a, , c] = getItems(root)
      data.value = [data.value[2], { key: 'a', label: 'A2' }]
      await nextTick()
      expect(getItems(root)).toEqual([c, a])
      expect(getTexts(getItems(root))).toEqual(['C', 'A2'])

      data.value = []
      await nextTick()
      expect(getItems(root)).toEqual([])
    })

    it('takes a function as itemKey', async () => {
      const data = ref(createData('A', 'B'))
      const root = render(() => <Overflow data={data.value} itemKey={(item: ItemType) => `k-${item.key}`} renderItem={renderItem} />)
      const [, b] = getItems(root)
      data.value = data.value.slice(1)
      await nextTick()
      expect(getItems(root)).toEqual([b])
    })

    it('passes the index and reacts to what renderItem reads', async () => {
      const state = reactive({ suffix: '!' })
      const fn = (item: ItemType, info: { index: number }) => <b>{`${info.index}${item.label}${state.suffix}`}</b>
      const root = render(() => <Overflow data={createData('A', 'B')} renderItem={fn} />)
      expect(getTexts(getItems(root))).toEqual(['0A!', '1B!'])
      state.suffix = '?'
      await nextTick()
      expect(getTexts(getItems(root))).toEqual(['0A?', '1B?'])
    })

    it('uses a new renderItem, given as a prop or as a slot', async () => {
      const count = ref(0)
      // The value is only in the closure, so a new function is all there is to notice
      const root = render(() => {
        const text = `n${count.value}`
        return (
          <div>
            <Overflow data={createData('A')} renderItem={() => text} />
            <Overflow data={createData('A')} v-slots={{ renderItem: (item: ItemType, info: any) => `${item.label}${info.index}${text}` }} />
          </div>
        )
      }).parentElement!
      expect(getTexts(Array.from(root.children))).toEqual(['n0', 'A0n0'])
      count.value++
      await nextTick()
      expect(getTexts(Array.from(root.children))).toEqual(['n1', 'A0n1'])
    })

    it('renders nothing for an item without renderItem, or an undefined one', () => {
      const root = render(() => <Overflow data={createData('A')} />)
      expect(getTexts(getItems(root))).toEqual([''])
      wrapper.unmount()
      const getLabel = vi.fn(item => item ?? 'none')
      expect(getTexts(getItems(render(() => <Overflow data={[undefined, null, 0]} renderItem={getLabel} />)))).toEqual(['', 'none', '0'])
      expect(getLabel).not.toHaveBeenCalledWith(undefined, expect.anything())
    })

    it('uses itemComponent for every item', () => {
      const Item = defineComponent({
        name: 'MyItem',
        setup: (_, { slots }) => () => <li>{slots.default?.()}</li>,
      })
      const root = render(() => (
        <Overflow component="ul" itemComponent={Item} data={createData('A', 'B')} maxCount={1} renderItem={renderItem} suffix="end" />
      ))
      expect(Array.from(root.children, node => `${node.tagName} ${node.className} ${node.textContent}`)).toEqual([
        'LI vc-overflow-item A',
        'LI vc-overflow-item vc-overflow-item-rest + 1 ...',
        'LI vc-overflow-item vc-overflow-item-suffix end',
      ])
    })
  })

  describe('rest', () => {
    it('shows what maxCount leaves out', async () => {
      const state = reactive({ maxCount: 1 as number | undefined })
      const root = render(() => <Overflow data={createData('A', 'B', 'C')} maxCount={state.maxCount} renderItem={renderItem} />)
      expect(getTexts(getItems(root))).toEqual(['A'])
      expect(getExtra(root, 'rest')!.textContent).toBe('+ 2 ...')
      state.maxCount = 2
      await nextTick()
      expect(getTexts(getItems(root))).toEqual(['A', 'B'])
      expect(getExtra(root, 'rest')!.textContent).toBe('+ 1 ...')
      state.maxCount = 3
      await nextTick()
      expect(getExtra(root, 'rest')).toBeNull()
      state.maxCount = 0
      await nextTick()
      expect(getExtra(root, 'rest')!.textContent).toBe('+ 3 ...')
      state.maxCount = undefined
      await nextTick()
      expect(getTexts(getItems(root))).toEqual(['A', 'B', 'C'])
    })

    it('renders renderRest as a function, a node or a slot', async () => {
      const type = ref('fn')
      const data = createData('A', 'B', 'C')
      const root = render(() => {
        const text = type.value
        return (
          <Overflow
            data={data}
            maxCount={1}
            renderItem={renderItem}
            renderRest={text === 'fn' ? (items: ItemType[]) => <b>{items.map(item => item.key).join()}</b> : h('i', text)}
            v-slots={text.startsWith('slot') ? { renderRest: (items: ItemType[]) => <u>{`${text}${items.length}`}</u> } : {}}
          />
        )
      })
      const rest = () => getExtra(root, 'rest')!.firstElementChild!.outerHTML
      expect(rest()).toBe('<b>b,c</b>')
      for (const [value, html] of [['node', '<i>node</i>'], ['node2', '<i>node2</i>'], ['slot', '<u>slot2</u>'], ['slotted', '<u>slotted2</u>']]) {
        type.value = value
        await nextTick()
        expect(rest()).toBe(html)
      }
    })

    it('leaves the wrapper of renderRawRest to the user', async () => {
      const data = ref(createData('A', 'B', 'C'))
      const root = render(() => (
        <Overflow
          data={data.value}
          maxCount={1}
          renderItem={renderItem}
          renderRawRest={(items: ItemType[]) => <Overflow.Item component="span" class="mine">{items.length}</Overflow.Item>}
        />
      ))
      expect(root.querySelector('span')!.outerHTML).toContain('class="vc-overflow-item vc-overflow-item-rest mine"')
      expect(root.querySelector('.mine')!.textContent).toBe('2')
      data.value = createData('A', 'B')
      await nextTick()
      expect(root.querySelector('.mine')!.textContent).toBe('1')
    })
  })

  describe('raw items', () => {
    it('passes the context on to Overflow.Item', async () => {
      const onClick = vi.fn()
      const data = ref(createData('A', 'B'))
      const root = render(() => (
        <Overflow
          data={data.value}
          itemKey="key"
          renderRawItem={(item: ItemType, index: number) => (
            <Overflow.Item
              component="li"
              class={{ on: index === 0 }}
              style={{ color: 'red' }}
              title={item.label}
              onClick={() => onClick(item.key)}
            >
              {item.label}
            </Overflow.Item>
          )}
        />
      ))
      const [a, b] = getItems(root)
      expect(a.tagName).toBe('LI')
      expect(a.className).toBe('vc-overflow-item on')
      expect(b.className).toBe('vc-overflow-item')
      expect(a.style.cssText).toBe('opacity: 1; color: red;')
      expect(a.title).toBe('A')
      expect(getTexts([a, b])).toEqual(['A', 'B'])
      b.click()
      expect(onClick).toHaveBeenLastCalledWith('b')

      data.value = [data.value[1]]
      await nextTick()
      expect(getItems(root)).toEqual([b])
      expect(b.className).toBe('vc-overflow-item on')
    })

    it('takes ready-made nodes as the data, like Menu', async () => {
      const count = ref(1)
      const root = render(() => (
        <Overflow
          maxCount="invalidate"
          class="vc-overflow"
          data={Array.from({ length: count.value }, (_, i) => <Overflow.Item key={i} component="li">{`${i}/${count.value}`}</Overflow.Item>)}
          renderRawItem={(node: any) => node}
        />
      ))
      const [first] = root.children
      expect(first.outerHTML).toContain('0/1')
      count.value = 3
      await nextTick()
      expect(getTexts(Array.from(root.children))).toEqual(['0/3', '1/3', '2/3'])
      expect(root.children[0]).toBe(first)
    })

    it('renders Overflow.Item outside of an Overflow, or without a context, as a plain element', () => {
      const root = render(() => (
        <div>
          <Overflow.Item class="outside" title="t">x</Overflow.Item>
          <Overflow
            data={createData('A')}
            renderRawItem={() => (
              <OverflowContextProvider value={null}>
                <Overflow.Item component="span" class="inner">y</Overflow.Item>
              </OverflowContextProvider>
            )}
          />
        </div>
      ))
      const outside = root.previousElementSibling!
      expect([outside.tagName, outside.className, outside.getAttribute('title'), outside.textContent]).toEqual(['DIV', 'outside', 't', 'x'])
      expect(root.querySelector('span')!.className).toBe('inner')
    })

    it('does not hand the context of an item on to what is in it', () => {
      const root = render(() => (
        <Overflow
          data={createData('A')}
          renderRawItem={() => <Overflow.Item class="outer"><Overflow.Item class="nested" /></Overflow.Item>}
        />
      ))
      expect(root.querySelector('.outer')!.className).toBe('vc-overflow-item outer')
      expect(root.querySelector('.nested')!.className).toBe('nested')
    })
  })

  describe('prefix and suffix', () => {
    it('renders nodes, text, functions and slots', async () => {
      const type = ref('node')
      const root = render(() => {
        const text = type.value
        const content: any = { node: <b>node</b>, text: 'text', fn: () => <b>fn</b>, slot: 'hidden' }[text.replace(/\d/, '')]
        return (
          <Overflow
            data={createData('A')}
            renderItem={renderItem}
            prefix={content}
            suffix={content}
            v-slots={text.startsWith('slot') ? { prefix: () => <b>{text}</b>, suffix: () => <b>{text}</b> } : {}}
          />
        )
      })
      for (const value of ['node', 'text', 'fn', 'slot', 'slot2']) {
        type.value = value
        await nextTick()
        expect(getTexts(Array.from(root.children))).toEqual([value, 'A', value])
        expect(root.firstElementChild!.className).toBe('vc-overflow-item vc-overflow-item-prefix')
        expect(root.lastElementChild!.className).toBe('vc-overflow-item vc-overflow-item-suffix')
      }
    })

    it.each([[undefined], [null], [false], ['']])('renders nothing for %j', (value) => {
      const root = render(() => <Overflow data={createData('A')} renderItem={renderItem} prefix={value} suffix={value} />)
      expect(root.children).toHaveLength(1)
    })

    it('renders 0', () => {
      const root = render(() => <Overflow data={[]} prefix={0} />)
      expect(getExtra(root, 'prefix')!.textContent).toBe('0')
    })

    // In Vapor a function creates its content when it is called, so it cannot be asked beforehand
    it.skipIf(isVapor)('renders nothing for a function without content', async () => {
      const on = ref(false)
      const root = render(() => (
        <Overflow data={createData('A')} renderItem={renderItem} prefix={() => on.value ? 'on' : null} suffix={() => on.value && <b>on</b>} />
      ))
      expect(root.children).toHaveLength(1)
      on.value = true
      await nextTick()
      expect(getTexts(Array.from(root.children))).toEqual(['on', 'A', 'on'])
      on.value = false
      await nextTick()
      expect(root.children).toHaveLength(1)
    })

    it('calls a function for the content without a trace of the vnodes that are not rendered', async () => {
      const mounted = vi.fn()
      const unmounted = vi.fn()
      const Child = defineComponent({
        props: ['n'],
        setup(props) {
          onMounted(mounted)
          onUnmounted(unmounted)
          return () => <b>{props.n}</b>
        },
      })
      const count = ref(1)
      const root = render(() => (
        <Overflow
          data={createData('A')}
          renderItem={renderItem}
          suffix={() => <i>{Array.from({ length: count.value }, (_, i) => <Child n={i} />)}</i>}
        />
      ))
      for (const value of [3, 0, 2]) {
        count.value = value
        await nextTick()
        expect(getExtra(root, 'suffix')!.querySelectorAll('b')).toHaveLength(value)
        expect(mounted.mock.calls.length - unmounted.mock.calls.length).toBe(value)
      }
    })

    it('keeps the elements in the suffix while other things change', async () => {
      const data = ref(createData('A'))
      const input = ref<HTMLInputElement>()
      const root = render(() => (
        <Overflow data={data.value} renderItem={renderItem} suffix={() => <input ref={input} value={data.value.length} />} />
      ))
      const element = root.querySelector('input')!
      // Vue drops the ref of a vnode that a Vapor component asks a function for: it has no owner
      if (!isVapor)
        expect(input.value).toBe(element)
      data.value = createData('A', 'B')
      await nextTick()
      expect(root.querySelector('input')).toBe(element)
      expect(element.value).toBe('2')
    })
  })

  describe('responsive', () => {
    async function mountResponsive(labels: string[], props: Record<string, any> = {}, slots?: any) {
      const state = reactive({ data: createData(...labels), maxCount: 'responsive' as any, ...props })
      const root = render(() => <Overflow itemKey="key" renderItem={renderItem} {...state} v-slots={slots} />)
      await flushOverflow()
      return { root, state }
    }

    /** What the browser reports first: the container, then the items that fit by `itemWidth`. */
    async function measure(root: HTMLElement, width: number, itemWidth: number, restWidth = 20) {
      await resize([root, width])
      const rest = getExtra(root, 'rest')
      await resize([getItems(root), itemWidth], ...rest ? [[rest, restWidth] as [Element, number]] : [])
    }

    it('renders no item before the container is measured, and hides the rest', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C'])
      expect(getItems(root)).toHaveLength(0)
      const rest = getExtra(root, 'rest')!
      expect(rest.getAttribute('aria-hidden')).toBe('true')
      expect(rest.style.cssText).toBe('opacity: 0; height: 0px; overflow-y: hidden; order: 9007199254740991; pointer-events: none; position: absolute;')
    })

    it('renders at most as many items as fit by itemWidth', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C', 'D', 'E'], { itemWidth: 20 })
      await resize([root, 70])
      expect(getItems(root)).toHaveLength(3)
    })

    it('shows what fits and reports it', async () => {
      const onVisibleChange = vi.fn()
      const { root } = await mountResponsive(['A', 'B', 'C', 'D', 'E'], { onVisibleChange })
      await measure(root, 100, 25)
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])
      const rest = getExtra(root, 'rest')!
      expect(rest.textContent).toBe('+ 2 ...')
      expect(rest.hasAttribute('aria-hidden')).toBe(false)
      expect(rest.style.order).toBe('2')
      expect(getItems(root).map(item => item.style.order)).toEqual(['0', '1', '2', '3', '4'])
      expect(onVisibleChange).toHaveBeenLastCalledWith(2)

      await resize([root, 60])
      expect(getVisible(root)).toEqual(['A'])
      expect(rest.textContent).toBe('+ 4 ...')
      expect(onVisibleChange).toHaveBeenLastCalledWith(0)

      await resize([root, 125])
      expect(getVisible(root)).toEqual(['A', 'B', 'C', 'D', 'E'])
      expect(rest.getAttribute('aria-hidden')).toBe('true')
      expect(onVisibleChange).toHaveBeenLastCalledWith(4)
    })

    it('fits the last item in the place of the rest', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C'])
      await measure(root, 75, 25, 30)
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])
      await resize([root, 74])
      expect(getVisible(root)).toEqual(['A'])
    })

    it('uses the larger one of the last two widths of the rest', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C', 'D'])
      await measure(root, 95, 25, 45)
      expect(getVisible(root)).toEqual(['A', 'B'])
      await resize([getExtra(root, 'rest')!, 20])
      expect(getVisible(root)).toEqual(['A', 'B'])
      await resize([getExtra(root, 'rest')!, 10])
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])
    })

    it('takes the prefix and the suffix into account', async () => {
      const { root, state } = await mountResponsive(['A', 'B', 'C', 'D'], { prefix: 'P', suffix: 'S' })
      await measure(root, 110, 25)
      expect(getVisible(root)).toEqual(['A', 'B', 'C', 'D'])
      await resize([getExtra(root, 'prefix')!, 10], [getExtra(root, 'suffix')!, 15])
      expect(getVisible(root)).toEqual(['A', 'B'])
      const suffix = getExtra(root, 'suffix')!
      // Right behind the rest
      expect(suffix.style.position).toBe('absolute')
      expect(suffix.style.insetInlineStart || suffix.getAttribute('style')).toContain('80px')
      expect(suffix.style.order).toBe('1')
      expect(getExtra(root, 'prefix')!.style.order).toBe('-1')

      state.prefix = undefined
      await flushOverflow()
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])

      await resize([suffix, 0])
      expect(suffix.style.position).toBe('')
    })

    it('forgets the prefix when a suffix appears at the same time', async () => {
      const { root, state } = await mountResponsive(['A', 'B', 'C', 'D'], { prefix: 'P' })
      await measure(root, 110, 25)
      await resize([getExtra(root, 'prefix')!, 30])
      expect(getVisible(root)).toEqual(['A', 'B'])
      Object.assign(state, { prefix: undefined, suffix: 'S' })
      await flushOverflow()
      expect(getVisible(root)).toEqual(['A', 'B', 'C', 'D'])
    })

    it('does not fix the suffix when it does not fit next to the first item', async () => {
      const { root } = await mountResponsive(['A', 'B'], {}, { suffix: () => 'S' })
      await measure(root, 100, 60)
      const suffix = getExtra(root, 'suffix')!
      await resize([suffix, 30])
      expect(suffix.style.position).toBe('absolute')
      await resize([suffix, 50])
      expect(suffix.style.position).toBe('')
    })

    it('forgets the width of a removed item', async () => {
      const { root, state } = await mountResponsive(['A', 'B', 'C'])
      await measure(root, 60, 25)
      await resize([getItems(root)[2], 5])
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])
      state.data = createData('A', 'B')
      await flushOverflow()
      expect(getVisible(root)).toEqual(['A', 'B'])
      state.data = createData('A', 'B', 'C')
      await flushOverflow()
      expect(getVisible(root)).toEqual(['A'])
      await resize([getItems(root)[2], 5])
      expect(getVisible(root)).toEqual(['A', 'B', 'C'])
    })

    it('handles data that gets empty and back', async () => {
      const onVisibleChange = vi.fn()
      const { root, state } = await mountResponsive(['A', 'B'], { onVisibleChange, prefix: 'P' })
      await measure(root, 100, 25)
      expect(onVisibleChange).toHaveBeenLastCalledWith(1)
      state.data = []
      await flushOverflow()
      expect(getItems(root)).toEqual([])
      expect(getExtra(root, 'rest')).toBeNull()
      state.data = createData('C')
      await flushOverflow()
      await resize([getItems(root), 25])
      expect(getVisible(root)).toEqual(['C'])
    })

    it('switches between responsive and a number', async () => {
      const { root: first, state } = await mountResponsive(['A', 'B', 'C'])
      await measure(first, 60, 25)
      expect(getVisible(first)).toEqual(['A'])
      state.maxCount = 2
      await flushOverflow()
      const root = document.querySelector('.vc-overflow')!
      expect(getVisible(root)).toEqual(['A', 'B'])
      expect(getExtra(root, 'rest')!.textContent).toBe('+ 1 ...')
      expect(getItems(root)[0].style.order).toBe('')
      state.maxCount = 'responsive'
      await flushOverflow()
      const again = document.querySelector<HTMLElement>('.vc-overflow')!
      await measure(again, 60, 25)
      expect(getVisible(again)).toEqual(['A'])
    })

    it.each([true, false])('updates the content of what stays the same (component: %s)', async (component) => {
      const Item = defineComponent((_, { slots }) => () => <article>{slots.default?.()}</article>)
      const { root, state } = await mountResponsive(['A', 'B'], {
        prefix: 'P',
        suffix: 'S',
        itemComponent: component ? markRaw(Item) : undefined,
      })
      for (const maxCount of ['responsive', 1]) {
        state.maxCount = maxCount
        await flushOverflow()
        const getRoot = () => document.querySelector<HTMLElement>('.vc-overflow')!
        if (maxCount === 'responsive')
          await measure(root, 48, 20)
        for (const n of [1, 2]) {
          Object.assign(state, {
            prefix: `P${n}`,
            suffix: `S${n}`,
            renderItem: (item: ItemType, { index }: any) => `${item.label}${index}${n}`,
            renderRest: () => `rest${n}`,
          })
          await flushOverflow()
          expect(getTexts(Array.from(getRoot().children))).toEqual(maxCount === 1
            ? [`P${n}`, `A0${n}`, `rest${n}`, `S${n}`]
            : [`P${n}`, `A0${n}`, `B1${n}`, `rest${n}`, `S${n}`])
        }
      }
    })

    it('shows an item again without a trace of the hidden state', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C'])
      await measure(root, 60, 25)
      const last = getItems(root)[2]
      expect(last.style.cssText).toBe('opacity: 0; height: 0px; overflow-y: hidden; order: 2; pointer-events: none; position: absolute;')
      await resize([root, 100])
      expect(last.style.cssText).toBe('opacity: 1; order: 2;')
      expect(last.hasAttribute('aria-hidden')).toBe(false)
    })

    it.each(['ul', 'component'])('keeps track of its element while it starts and stops measuring (%s)', async (type) => {
      const Root = defineComponent((_, { slots, expose }) => {
        const nativeElement = ref()
        expose({ nativeElement })
        return () => <section ref={nativeElement}>{slots.default?.()}</section>
      })
      const el = ref()
      const { state } = await mountResponsive(['A', 'B'], { component: type === 'ul' ? 'ul' : markRaw(Root), ref: (node: any) => el.value = node })
      for (const maxCount of [1, 'responsive', 1]) {
        state.maxCount = maxCount
        await flushOverflow()
        const root = document.querySelector<HTMLElement>('.vc-overflow')!
        expect(el.value.nativeElement).toBe(root)
        if (maxCount === 'responsive') {
          await measure(root, 48, 25)
          expect(getVisible(root)).toEqual(['A'])
        }
      }
      wrapper.unmount()
      expect(el.value).toBeNull()
    })

    it('reports to a ResizeObserver.Collection around it', async () => {
      const onBatchResize = vi.fn()
      const root = render(() => (
        <ResizeObserver.Collection onBatchResize={onBatchResize}>
          <Overflow data={createData('A')} maxCount="responsive" renderItem={renderItem} />
        </ResizeObserver.Collection>
      ))
      await resize([root, 60])
      expect(onBatchResize).toHaveBeenLastCalledWith([expect.objectContaining({ element: root, data: undefined })])
      const [item] = getItems(root)
      await resize([item, 25])
      expect(onBatchResize).toHaveBeenLastCalledWith([expect.objectContaining({ element: item, data: undefined })])
    })

    it('measures raw items and a raw rest', async () => {
      const { root } = await mountResponsive(['A', 'B', 'C'], {
        component: 'ul',
        renderRawItem: (item: ItemType) => <Overflow.Item component="li">{item.label}</Overflow.Item>,
        renderRawRest: (items: ItemType[]) => <Overflow.Item component="li" class="mine">{items.length}</Overflow.Item>,
      })
      await resize([root, 60])
      const mine = root.querySelector<HTMLElement>('.mine')!
      const items = getItems(root).filter(item => item !== mine)
      await resize([items, 25], [mine, 20])
      expect(items.map(item => item.getAttribute('aria-hidden'))).toEqual([null, 'true', 'true'])
      expect(mine.textContent).toBe('2')
      expect(mine.style.order).toBe('0')
    })

    it('works with a component as the root and as the item', async () => {
      const Root = defineComponent((_, { slots }) => () => <section>{slots.default?.()}</section>)
      const Item = defineComponent((_, { slots }) => () => <article>{slots.default?.()}</article>)
      const { root } = await mountResponsive(['A', 'B', 'C'], { component: markRaw(Root), itemComponent: markRaw(Item) })
      expect(root.tagName).toBe('SECTION')
      await measure(root, 60, 25)
      expect(getItems(root)[0].tagName).toBe('ARTICLE')
      expect(getVisible(root)).toEqual(['A'])
    })
  })

  it.each([undefined, 3, 'responsive'])('hands on attributes of any name with maxCount %s', async (maxCount) => {
    const names = { disabled: true, is: 'a', size: 'b' }
    const root = render(() => (
      <Overflow
        {...names as any}
        data={createData('A', 'B')}
        maxCount={maxCount as any}
        renderRawItem={(item: ItemType) => <Overflow.Item {...names as any}>{item.label}</Overflow.Item>}
      />
    ))
    await flushOverflow()
    if (maxCount === 'responsive')
      await resize([root, 100])

    const elements = [root, ...getItems(root)]
    expect(elements).toHaveLength(3)
    elements.forEach((element) => {
      expect(element.localName).toBe('div')
      expect(element.getAttribute('is')).toBe('a')
      expect(element.getAttribute('size')).toBe('b')
      expect(element.hasAttribute('disabled')).toBe(true)
    })
  })

  it('shares the context as a computed', () => {
    const value = computed(() => ({ prefixCls: 'x', order: 1, registerSize: vi.fn(), display: true, responsive: false, invalidate: false }))
    wrapper = mount(() => (
      <OverflowContextProvider value={value.value}>
        <Overflow.Item>in</Overflow.Item>
      </OverflowContextProvider>
    ))
    expect(wrapper.find('.x').text()).toBe('in')
  })
})
