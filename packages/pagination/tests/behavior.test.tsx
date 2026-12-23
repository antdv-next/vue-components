import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import type { PaginationProps } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, inject, nextTick, reactive, shallowReactive } from 'vue'
import Pagination from '../src'
import enUS from '../src/locale/en_US'

type Props = PaginationProps & Record<string, any>

let wrapper: VueWrapper<any>

function render(props: Props = {}) {
  wrapper = mount(Pagination, {
    props: { onChange: () => {}, locale: enUS, ...props } as any,
    attachTo: document.body,
  })
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

const p = '.vc-pagination'

/** `<2>` is the current page, `«` and `»` are the jumpers. */
function pages() {
  return wrapper.findAll(`${p} > li`).map((li) => {
    const cls = li.classes()
    if (cls.includes('vc-pagination-jump-prev'))
      return '«'
    if (cls.includes('vc-pagination-jump-next'))
      return '»'
    if (!cls.includes('vc-pagination-item'))
      return ''
    return cls.includes('vc-pagination-item-active') ? `<${li.text()}>` : li.text()
  }).filter(Boolean).join(' ')
}

function press(target: DOMWrapper<Element>, key: string, keyCode: number, type = 'keyup') {
  return target.trigger(type, { key, keyCode })
}

async function type(input: DOMWrapper<Element>, value: string) {
  (input.element as HTMLInputElement).value = value
  await input.trigger('input')
}

describe('pages', () => {
  it.each([
    [0, 1, '1'],
    [10, 1, '<1>'],
    [70, 4, '1 2 3 <4> 5 6 7'],
    [100, 1, '<1> 2 3 4 5 » 10'],
    [100, 3, '1 2 <3> 4 5 » 10'],
    [100, 4, '1 2 3 <4> 5 » 10'],
    [100, 5, '1 « 4 <5> 6 » 10'],
    [100, 8, '1 « 6 7 <8> 9 10'],
    [100, 10, '1 « 6 7 8 9 <10>'],
    [100, 99, '1 « 6 7 8 9 <10>'],
    [100, 0, '<1> 2 3 4 5 » 10'],
  ])('shows those around the current one: total %i, page %i', (total, current, expected) => {
    render({ total, current })
    expect(pages()).toBe(expected)
  })

  it.each([
    [50, 3, '1 2 <3> 4 5'],
    [100, 1, '<1> 2 3 » 10'],
    [100, 3, '1 2 <3> 4 » 10'],
    [100, 5, '1 « 4 <5> 6 » 10'],
    [100, 9, '1 « 8 <9> 10'],
  ])('shows less of them: total %i, page %i', (total, current, expected) => {
    render({ total, current, showLessItems: true })
    expect(pages()).toBe(expected)
  })

  it('needs no space for jumpers that are not there', async () => {
    render({ total: 100, current: 5, showPrevNextJumpers: false })
    expect(pages()).toBe('1 3 4 <5> 6 7 10')
    await wrapper.setProps({ showPrevNextJumpers: true, itemRender: (_page: number, type: string, element: any) => type === 'jump-prev' ? null : element })
    expect(pages()).toBe('1 3 4 <5> 6 » 10')
    await wrapper.setProps({ itemRender: undefined })
    expect(pages()).toBe('1 « 4 <5> 6 » 10')
  })

  it('marks the pages next to a jumper', () => {
    render({ total: 100, current: 5 })
    const getClasses = (page: number) => wrapper.find(`${p}-item-${page}`).classes().sort()
    expect(getClasses(4)).toEqual(['vc-pagination-item', 'vc-pagination-item-4', 'vc-pagination-item-after-jump-prev'])
    expect(getClasses(5)).toEqual(['vc-pagination-item', 'vc-pagination-item-5', 'vc-pagination-item-active'])
    expect(getClasses(6)).toEqual(['vc-pagination-item', 'vc-pagination-item-6', 'vc-pagination-item-before-jump-next'])
  })

  it('has a disabled page if there is none', async () => {
    const onChange = vi.fn()
    render({ total: 0, onChange })
    const item = wrapper.find(`${p}-item`)
    expect(item.classes()).toEqual(['vc-pagination-item', 'vc-pagination-item-1', 'vc-pagination-item-disabled'])
    expect(item.find('a').attributes('aria-disabled')).toBe('true')
    await item.find('a').trigger('click')
    expect(onChange).not.toHaveBeenCalled()
    await wrapper.setProps({ total: 20 })
    expect(pages()).toBe('<1> 2')
  })

  it('hides itself for a single page', async () => {
    render({ total: 10, hideOnSinglePage: true })
    expect(wrapper.find('ul').exists()).toBe(false)
    await wrapper.setProps({ total: 11 })
    expect(pages()).toBe('<1> 2')
    await wrapper.setProps({ total: 5 })
    expect(wrapper.find('ul').exists()).toBe(false)
  })

  it('stays on the last page when there are fewer', async () => {
    render({ total: 100, defaultCurrent: 10 })
    await wrapper.setProps({ total: 25 })
    expect(pages()).toBe('1 2 <3>')
    await wrapper.setProps({ total: 100 })
    expect(pages()).toBe('1 « 6 7 8 9 <10>')
  })
})

describe('changes', () => {
  it('follows its own state', async () => {
    const onChange = vi.fn()
    render({ total: 200, onChange })
    const click = (selector: string) => wrapper.find(`${p}-${selector} > *`).trigger('click')
    await click('prev')
    expect(onChange).not.toHaveBeenCalled()
    await click('next')
    expect(pages()).toBe('1 <2> 3 4 5 » 20')
    await click('jump-next')
    expect(pages()).toBe('1 « 6 <7> 8 » 20')
    await click('jump-prev')
    await click('item-20')
    expect(pages()).toBe('1 « 16 17 18 19 <20>')
    await click('next')
    await click('jump-prev')
    await click('prev')
    await click('item-14')
    expect(onChange.mock.calls).toEqual([[2, 10], [7, 10], [2, 10], [20, 10], [15, 10], [14, 10]])
  })

  it('jumps by 3 with less items', async () => {
    const onChange = vi.fn()
    render({ total: 200, defaultCurrent: 10, showLessItems: true, onChange })
    expect(wrapper.find(`${p}-jump-next button`).attributes('title')).toBe('Next 3 Pages')
    await wrapper.find(`${p}-jump-next button`).trigger('click')
    await wrapper.find(`${p}-jump-prev button`).trigger('click')
    expect(onChange.mock.calls).toEqual([[13, 10], [10, 10]])
  })

  it('stays where `current` is', async () => {
    const onChange = vi.fn()
    render({ total: 50, current: 2, onChange })
    await wrapper.find(`${p}-item-4 a`).trigger('click')
    expect(onChange.mock.calls).toEqual([[4, 10]])
    expect(pages()).toBe('1 <2> 3 4 5')
    await wrapper.setProps({ current: 4 })
    expect(pages()).toBe('1 2 3 <4> 5')
  })

  it('keeps the element and the focus of a page that moves in the list', async () => {
    render({ total: 200, defaultCurrent: 3 })
    const first = wrapper.find(`${p}-item-1 a`)
    ;(first.element as HTMLElement).focus()
    await first.trigger('click')
    const fifth = wrapper.find(`${p}-item-5 a`).element as HTMLElement
    fifth.focus()
    await wrapper.find(`${p}-item-5 a`).trigger('click')
    expect(pages()).toBe('1 « 4 <5> 6 » 20')
    expect(wrapper.find(`${p}-item-5 a`).element).toBe(fifth)
    expect(document.activeElement).toBe(fifth)
    expect(fifth.getAttribute('aria-current')).toBe('page')
    expect(wrapper.find(`${p}-item-1 a`).element).toBe(first.element)
    expect(first.attributes('aria-current')).toBeUndefined()

    for (const name of ['next', 'jump-next']) {
      const button = wrapper.find(`${p}-${name} button`)
      ;(button.element as HTMLElement).focus()
      await button.trigger('click')
      expect(document.activeElement).toBe(wrapper.find(`${p}-${name} button`).element)
    }
  })

  it('keeps the focus on what `itemRender` made', async () => {
    render({ total: 200, defaultCurrent: 5, itemRender: (_page: number, type: string, element: any) => type === 'next' ? <a href="#next">Next</a> : element })
    for (const selector of ['prev button', 'next a', 'jump-next button']) {
      const control = wrapper.find(`${p}-${selector}`)
      ;(control.element as HTMLElement).focus()
      await control.trigger('click')
      await nextTick()
      expect(document.activeElement).toBe(wrapper.find(`${p}-${selector}`).element)
    }
  })

  it('ignores everything while it is disabled', async () => {
    const onChange = vi.fn()
    render({ total: 200, defaultCurrent: 5, disabled: true, onChange })
    expect(wrapper.find('ul').classes()).toContain('vc-pagination-disabled')
    for (const li of wrapper.findAll('li:not(.vc-pagination-options)')) {
      const control = li.find('button, a')
      expect(control.attributes('tabindex')).toBe('-1')
      await control.trigger('click')
      await control.trigger('keydown', { key: 'Enter' })
    }
    expect(onChange).not.toHaveBeenCalled()
    await wrapper.setProps({ disabled: false })
    const next = wrapper.find(`${p}-next button`)
    expect(next.attributes('disabled')).toBeUndefined()
    expect(next.attributes('aria-disabled')).toBeUndefined()
    expect(wrapper.find('ul').attributes('aria-disabled')).toBeUndefined()
    await next.trigger('click')
    expect(onChange.mock.calls).toEqual([[6, 10]])
  })

  it('takes Space and Enter on links, and leaves other keys', async () => {
    const onChange = vi.fn()
    render({ total: 50, onChange })
    const second = wrapper.find(`${p}-item-2 a`)
    for (const [key, prevented] of [['a', false], [' ', true]] as const) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      second.element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(prevented)
    }
    expect(onChange.mock.calls).toEqual([[2, 10]])
  })
})

describe('content', () => {
  it('has titles and labels', async () => {
    render({ total: 100, defaultCurrent: 5 })
    const getTitles = () => wrapper.findAll('[title]').map(node => `${node.element.tagName} ${node.attributes('title')}`)
    expect(getTitles()).toEqual([
      'BUTTON Previous Page',
      'LI 1',
      'BUTTON Previous 5 Pages',
      'LI 4',
      'LI 5',
      'LI 6',
      'BUTTON Next 5 Pages',
      'LI 10',
      'BUTTON Next Page',
    ])
    expect(wrapper.findAll('[aria-label]').map(node => node.attributes('aria-label'))).toEqual([
      'Previous Page',
      'Page 1',
      'Previous 5 Pages',
      'Page 4',
      'Page 5',
      'Page 6',
      'Next 5 Pages',
      'Page 10',
      'Next Page',
    ])
    await wrapper.setProps({ showTitle: false })
    expect(getTitles()).toEqual([])
    await wrapper.setProps({ showTitle: true, locale: { ...enUS, page: 'Seite', next_page: 'Weiter' } })
    expect(wrapper.find(`${p}-item-4 a`).attributes('aria-label')).toBe('Seite 4')
    expect(wrapper.find(`${p}-next button`).attributes()).toMatchObject({ 'title': 'Weiter', 'aria-label': 'Weiter' })
  })

  it('shows the total', async () => {
    const showTotal = vi.fn((total: number, range: [number, number]): any => `${range[0]}-${range[1]} of ${total}`)
    render({ total: 25, defaultCurrent: 2, showTotal })
    const text = () => wrapper.find(`${p}-total-text`).text()
    expect(text()).toBe('11-20 of 25')
    await wrapper.find(`${p}-item-3 a`).trigger('click')
    expect(text()).toBe('21-25 of 25')
    await wrapper.setProps({ total: 0 })
    expect(text()).toBe('0-0 of 0')
    await wrapper.setProps({ showTotal: (total: number) => <b>{total}</b> })
    expect(wrapper.find(`${p}-total-text b`).text()).toBe('0')
    await wrapper.setProps({ showTotal: undefined })
    expect(wrapper.find(`${p}-total-text`).exists()).toBe(false)
  })

  it('calls `itemRender` with page and type', () => {
    const itemRender = vi.fn((_page: number, _type: string, element: any) => element)
    render({ total: 100, defaultCurrent: 6, itemRender })
    const calls = itemRender.mock.calls.map(([page, type]) => `${type} ${page}`)
    expect([...new Set(calls)].sort()).toEqual([
      'jump-next 10',
      'jump-prev 1',
      'next 7',
      'page 1',
      'page 10',
      'page 5',
      'page 6',
      'page 7',
      'prev 5',
    ])
    expect(pages()).toBe('1 « 5 <6> 7 » 10')
  })

  it.each([null, undefined, false, ''])('leaves out an item that is %j', (value: any) => {
    render({ total: 100, itemRender: () => value })
    expect(wrapper.findAll(`${p} > li`).map(li => li.classes()[0])).toEqual(['vc-pagination-options'])
  })

  it('lets the list item act for plain content', async () => {
    const onChange = vi.fn()
    render({ total: 30, defaultCurrent: 2, onChange, itemRender: (page: number, type: string) => type === 'page' ? ['p', page] : type })
    const next = wrapper.find(`${p}-next`)
    expect(next.text()).toBe('next')
    expect(next.attributes()).toEqual({ 'class': 'vc-pagination-next', 'tabindex': '0', 'aria-label': 'Next Page' })
    const second = wrapper.find(`${p}-item-2`)
    expect(second.text()).toBe('p2')
    expect(second.attributes()).toEqual({ 'title': '2', 'class': 'vc-pagination-item vc-pagination-item-2 vc-pagination-item-active', 'tabindex': '0', 'aria-label': 'Page 2', 'aria-current': 'page' })
    await next.trigger('click')
    expect(next.attributes()).toEqual({ 'class': 'vc-pagination-next vc-pagination-disabled', 'tabindex': '-1', 'aria-label': 'Next Page', 'aria-disabled': 'true' })
    await next.trigger('click')
    await next.trigger('keydown', { key: 'Enter' })
    await wrapper.find(`${p}-item-1`).trigger('keydown', { key: ' ' })
    expect(onChange.mock.calls).toEqual([[3, 10], [1, 10]])
  })

  it('ignores events beside the control of an item', async () => {
    const onChange = vi.fn()
    render({ total: 30, defaultCurrent: 2, onChange, itemRender: (page: number, type: string, element: any) => type === 'page' ? <a>{page}</a> : element })
    for (const item of [`${p}-item-3`, `${p}-next`]) {
      await wrapper!.find(item).trigger('click')
      await wrapper!.find(item).trigger('keydown', { key: 'Enter' })
    }
    expect(onChange).not.toHaveBeenCalled()
    await wrapper!.find(`${p}-item-3 a`).trigger('keydown', { key: 'Enter' })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('gives the semantics to the element of `itemRender`', async () => {
    const state = reactive({ tag: 'span' })
    render({
      total: 50,
      itemRender: (page: number, type: string, element: any) => {
        if (type !== 'page')
          return element
        const attrs = { 'href': state.tag === 'a' ? `#${page}` : undefined, 'aria-label': page === 2 ? 'own' : undefined, 'role': 'mine' }
        const Tag = state.tag as any
        return <Tag {...attrs}>{page}</Tag>
      },
    })
    const getAttrs = (page: number) => wrapper.find(`${p}-item-${page} > *`).attributes()
    expect(getAttrs(1)).toEqual({ 'role': 'button', 'aria-label': 'Page 1', 'aria-current': 'page', 'tabindex': '0' })
    expect(getAttrs(2)).toEqual({ 'role': 'button', 'aria-label': 'own', 'tabindex': '0' })
    state.tag = 'a'
    await nextTick()
    expect(getAttrs(1)).toEqual({ 'href': '#1', 'aria-label': 'Page 1', 'aria-current': 'page', 'tabindex': '0' })
    state.tag = 'button'
    await nextTick()
    expect(getAttrs(3)).toEqual({ 'type': 'button', 'role': 'button', 'aria-label': 'Page 3', 'tabindex': '0' })
    expect(wrapper.find(`${p}-item-3`).attributes()).toEqual({ title: '3', class: 'vc-pagination-item vc-pagination-item-3' })
  })

  it('updates components that were cloned', async () => {
    const Icon = defineComponent({ props: { text: String }, setup: props => () => <i>{props.text}</i> })
    const Tip = defineComponent({ setup: (_, { slots }) => () => cloneVNode(slots.default!()[0], { class: 'tip' }) })
    render({
      total: 100,
      prevIcon: cloneVNode(<Icon text="back" />, { class: 'cloned' }),
      itemRender: (page: number, type: string, element: any) => type === 'page'
        ? <Tip>{{ default: () => <Icon text={`p${page}`} /> }}</Tip>
        : cloneVNode(type === 'prev' ? element : <Icon text={type} />, { class: type }),
    })
    const getClasses = () => wrapper.findAll('li i').map(node => `${node.classes().join('.')} ${node.text()}`)
    expect(getClasses()).toEqual(['cloned.prev back', 'tip p1', 'tip p2', 'tip p3', 'tip p4', 'tip p5', 'jump-next jump-next', 'tip p10', 'next next'])
    await wrapper.find(`${p}-item-10`).trigger('click')
    await wrapper.setProps({ showLessItems: true })
    expect(getClasses()).toEqual(['cloned.prev back', 'tip p1', 'jump-prev jump-prev', 'tip p8', 'tip p9', 'tip p10', 'next next'])
  })

  it('uses icons', async () => {
    const state = shallowReactive<Props>({ jumpPrevIcon: '<<', jumpNextIcon: <i>jump</i>, prevIcon: 0 as any, nextIcon: <a class="own">next</a> })
    wrapper = mount(() => <Pagination total={200} defaultCurrent={10} locale={enUS} {...state} />)
    expect(wrapper.find(`${p}-jump-prev`).classes()).toEqual(['vc-pagination-jump-prev', 'vc-pagination-jump-prev-custom-icon'])
    expect(wrapper.find(`${p}-jump-prev`).text()).toBe('<<')
    expect(wrapper.find(`${p}-jump-prev`).attributes('aria-label')).toBe('Previous 5 Pages')
    expect(wrapper.find(`${p}-jump-next i`).attributes('role')).toBe('button')
    expect(wrapper.find(`${p}-prev`).text()).toBe('0')
    expect(wrapper.find(`${p}-next a`).attributes()).toEqual({ 'class': 'own', 'role': 'button', 'aria-label': 'Next Page', 'tabindex': '0' })
    Object.assign(state, { jumpPrevIcon: undefined, jumpNextIcon: undefined, prevIcon: '', nextIcon: 'text' })
    await nextTick()
    expect(wrapper.find(`${p}-jump-prev`).classes()).toEqual(['vc-pagination-jump-prev'])
    expect(wrapper.findAll(`button${p}-item-link`)).toHaveLength(3)
    expect(wrapper.find(`${p}-next`).text()).toBe('text')
  })

  it('calls an icon with its props', async () => {
    const prevIcon = (props: any) => <i data-disabled={String(props.disabled)}>{props.prefixCls}</i>
    render({ total: 200, prevIcon: prevIcon as any, prefixCls: 'x' })
    const li = wrapper.find('.x-prev')
    expect(li.text()).toBe('x')
    expect(li.attributes()).toMatchObject({ 'tabindex': '-1', 'aria-disabled': 'true' })
    expect(li.find('i').attributes()).toEqual({ 'data-disabled': 'true' })
    await wrapper.find('.x-next button').trigger('click')
    expect(li.attributes('tabindex')).toBe('0')
    expect(li.find('i').attributes()).toEqual({ 'data-disabled': 'false' })
  })

  it('keeps the content of an icon function when the item changes', async () => {
    const Icon = defineComponent(() => {
      const text = inject('text')
      return () => <s>{text}</s>
    })
    const props = reactive<Props>({
      total: 10,
      nextIcon: (() => <Icon />) as any,
      itemRender: (_page, _type, node) => [node, 'more'],
    })
    wrapper = mount(() => <Pagination {...props} />, { global: { provide: { text: 'icon' } } })
    expect(wrapper.find(`${p}-next`).text()).toBe('iconmore')
    props.total = 70
    await nextTick()
    expect(wrapper.find(`${p}-next`).text()).toBe('iconmore')
    props.itemRender = undefined
    await nextTick()
    expect(wrapper.find(`${p}-next`).text()).toBe('icon')
  })

  it('has classes, styles and attributes', async () => {
    const state = shallowReactive<Props>({
      'class': 'root',
      'className': 'prop',
      'style': { color: 'red' },
      'align': 'end',
      'data-a': '1',
      'aria-label': 'pages',
      'id': 'dropped',
      'classNames': { item: 'item-cls' },
      'styles': { item: { color: 'blue' } },
    })
    wrapper = mount(() => <Pagination total={200} defaultCurrent={10} showTitle={false} {...state} />)
    const root = wrapper.find('ul')
    expect(root.attributes()).toEqual({ 'class': 'vc-pagination prop root vc-pagination-end', 'style': 'color: red;', 'data-a': '1', 'aria-label': 'pages' })
    expect(wrapper.findAll('.item-cls').map(li => li.attributes('style'))).toEqual(Array.from({ length: 7 }, () => 'color: blue;'))
    expect(wrapper.find(`${p}-jump-prev`).attributes('style')).toBeUndefined()
    Object.assign(state, { 'class': 'other', 'align': 'center', 'classNames': undefined, 'styles': undefined, 'data-b': '2' })
    delete state['data-a']
    await nextTick()
    expect(root.attributes()).toEqual({ 'class': 'vc-pagination prop other vc-pagination-center', 'style': 'color: red;', 'aria-label': 'pages', 'data-b': '2' })
    expect(wrapper.find('.item-cls').exists()).toBe(false)
    expect(wrapper.find('[style*=blue]').exists()).toBe(false)
  })
})

describe('size changer', () => {
  function renderSelect({ size, disabled, onSizeChange, className, options, ...rest }: any) {
    return (
      <select class={className} disabled={disabled} aria-label={rest['aria-label']} data-size={size} onChange={(e: any) => onSizeChange(e.target.value)}>
        {options.map((option: any) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    )
  }

  it('changes the page size', async () => {
    const onChange = vi.fn()
    const onShowSizeChange = vi.fn()
    render({ total: 200, defaultCurrent: 15, onChange, onShowSizeChange, sizeChangerRender: renderSelect })
    const select = () => wrapper.find('select')
    expect(select().attributes()).toEqual({ 'class': 'vc-pagination-options-size-changer', 'aria-label': 'Page Size', 'data-size': '10' })
    expect(select().text()).toBe('10 / page20 / page50 / page100 / page')
    ;(select().element as HTMLSelectElement).value = '20'
    await select().trigger('change')
    expect(onShowSizeChange.mock.calls).toEqual([[15, 20]])
    expect(onChange.mock.calls).toEqual([[10, 20, { recommendPage: 8 }]])
    expect(select().attributes('data-size')).toBe('20')
    expect(pages()).toBe('1 « 6 7 8 9 <10>')
    await wrapper.find(`${p}-item-9 a`).trigger('click')
    expect(onChange.mock.lastCall).toEqual([9, 20])
  })

  it('has the current size among the options', async () => {
    render({ total: 200, pageSize: 25, pageSizeOptions: [10, 100], sizeChangerRender: renderSelect, disabled: true })
    const values = () => wrapper.findAll('option').map(option => option.attributes('value'))
    expect(values()).toEqual(['10', '25', '100'])
    expect(wrapper.find('select').attributes('disabled')).toBeDefined()
    await wrapper.setProps({ pageSize: 100, disabled: false, locale: { ...enUS, items_per_page: 'each' } })
    expect(values()).toEqual(['10', '100'])
    expect(wrapper.find('select').attributes('disabled')).toBeUndefined()
    expect(wrapper.find('option').text()).toBe('10 each')
  })

  it('is there above 50, or as told', async () => {
    render({ total: 50, sizeChangerRender: renderSelect })
    const shown = () => wrapper.find('select').exists()
    expect(shown()).toBe(false)
    await wrapper.setProps({ total: 51 })
    expect(shown()).toBe(true)
    await wrapper.setProps({ totalBoundaryShowSizeChanger: 100 })
    expect(shown()).toBe(false)
    await wrapper.setProps({ showSizeChanger: true })
    expect(shown()).toBe(true)
    await wrapper.setProps({ showSizeChanger: false, total: 1000 })
    expect(shown()).toBe(false)
    expect(wrapper.find(`${p}-options`).exists()).toBe(false)
    await wrapper.setProps({ showSizeChanger: true, sizeChangerRender: undefined })
    expect(wrapper.find(`${p}-options`).text()).toBe('')
  })
})

describe('quick jumper', () => {
  it('goes to a page with Enter or on blur', async () => {
    const onChange = vi.fn()
    render({ total: 200, showQuickJumper: true, onChange })
    const jumper = wrapper.find(`${p}-options-quick-jumper`)
    expect(jumper.text()).toBe('Go toPage')
    const input = jumper.find('input')
    const element = input.element as HTMLInputElement
    expect(input.attributes('aria-label')).toBe('Page')
    await type(input, '4')
    await press(input, 'a', 65)
    expect(onChange).not.toHaveBeenCalled()
    await press(input, 'Enter', 13)
    expect(pages()).toBe('1 2 3 <4> 5 » 20')
    await nextTick()
    expect(element.value).toBe('')

    await type(input, '99')
    await input.trigger('blur')
    await nextTick()
    expect(onChange.mock.calls).toEqual([[4, 10], [20, 10]])
    expect(element.value).toBe('')

    // A click on a page is what counts then
    await type(input, '3')
    element.dispatchEvent(new FocusEvent('blur', { relatedTarget: wrapper.find(`${p}-prev button`).element }))
    await nextTick()
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(element.value).toBe('')
  })

  it('has a button', async () => {
    const onChange = vi.fn()
    render({ total: 200, showQuickJumper: { goButton: true }, onChange })
    const input = wrapper.find(`${p}-options-quick-jumper input`)
    const button = () => wrapper.find(`button${p}-options-quick-jumper-button`)
    expect(button().text()).toBe('confirm')
    await type(input, '6')
    await input.trigger('blur')
    expect(onChange).not.toHaveBeenCalled()
    await button().trigger('click')
    expect(onChange.mock.calls).toEqual([[6, 10]])

    await wrapper.setProps({ showQuickJumper: { goButton: <b>go</b> } })
    expect(button().exists()).toBe(false)
    await type(input, '7')
    await wrapper.find(`${p}-options-quick-jumper span b`).trigger('click')
    expect(onChange.mock.lastCall).toEqual([7, 10])
    await wrapper.setProps({ showQuickJumper: { goButton: 'text' }, disabled: true })
    expect(wrapper.find(`${p}-options-quick-jumper > span`).text()).toBe('text')
    expect(input.attributes('disabled')).toBeDefined()
  })

  it('is there for more than one page only', async () => {
    render({ total: 10, showQuickJumper: true })
    expect(wrapper.find(`${p}-options`).exists()).toBe(false)
    await wrapper.setProps({ total: 11 })
    expect(wrapper.find(`${p}-options-quick-jumper`).exists()).toBe(true)
  })
})

describe('simple', () => {
  it('has an input for the page', async () => {
    const onChange = vi.fn()
    render({ total: 100, defaultCurrent: 3, simple: true, onChange })
    expect(wrapper.find('ul').classes()).toContain('vc-pagination-simple')
    expect(pages()).toBe('')
    const pager = wrapper.find(`${p}-simple-pager`)
    expect(pager.attributes('title')).toBe('3/10')
    expect(pager.text()).toBe('/10')
    const input = pager.find('input')
    const element = input.element as HTMLInputElement
    expect(element.value).toBe('3')
    expect(input.attributes()).toMatchObject({ 'size': '3', 'aria-label': 'Go to' })

    element.value = '7'
    await press(input, 'Enter', 13)
    element.value = '99'
    await input.trigger('blur')
    expect(element.value).toBe('10')
    await press(input, 'ArrowUp', 38)
    await press(input, 'ArrowDown', 40)
    expect(onChange.mock.calls).toEqual([[7, 10], [10, 10], [9, 10], [10, 10]])
    const event = new KeyboardEvent('keydown', { keyCode: 38, cancelable: true } as any)
    element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)

    await wrapper.find(`${p}-prev button`).trigger('click')
    expect(element.value).toBe('9')
    element.value = 'x'
    await press(input, 'Enter', 13)
    expect(onChange).toHaveBeenCalledTimes(5)
  })

  it('is read only', async () => {
    render({ total: 100, defaultCurrent: 3, simple: { readOnly: true }, classNames: { item: 'own' }, styles: { item: { color: 'red' } } })
    const pager = wrapper.find(`${p}-simple-pager`)
    expect(pager.text()).toBe('3/10')
    expect(pager.classes()).toEqual(['vc-pagination-simple-pager', 'own'])
    expect(pager.attributes('style')).toBe('color: red;')
    await wrapper.find(`${p}-next button`).trigger('click')
    expect(pager.text()).toBe('4/10')
    await wrapper.setProps({ simple: {} })
    expect(pager.find('input').exists()).toBe(true)
    await wrapper.setProps({ simple: false })
    expect(pages()).toBe('1 2 3 <4> 5 » 10')
  })

  it('has a button to go to the page', async () => {
    const onChange = vi.fn()
    render({ total: 100, simple: true, showQuickJumper: { goButton: true }, onChange })
    const button = wrapper.find(`${p}-options-quick-jumper > span > li${p}-simple-pager > button`)
    expect(button.text()).toBe('confirm')
    expect(button.element.parentElement!.title).toBe('Go to1/10')
    const input = wrapper.find(`${p}-simple-pager input`)
    ;(input.element as HTMLInputElement).value = '6'
    await press(input, '6', 54)
    expect(onChange).not.toHaveBeenCalled()
    await button.trigger('click')
    expect(onChange.mock.calls).toEqual([[6, 10]])

    await wrapper.setProps({ showQuickJumper: { goButton: <i>go</i> }, showTitle: false })
    const go = wrapper.find(`${p}-options-quick-jumper > span > li${p}-simple-pager > span > i`)
    expect(go.element.closest('li')!.hasAttribute('title')).toBe(false)
    ;(input.element as HTMLInputElement).value = '8'
    await press(input, '8', 56)
    await go.trigger('click')
    expect(onChange.mock.lastCall).toEqual([8, 10])
  })
})
