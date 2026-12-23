import type { PaginationProps } from '../../src'
import createNode from '@v-c/util/dist/createNode'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Pagination from '../../src'
import enUS from '../../src/locale/en_US'
import Injected from './Injected.vue'
import Probe from './Probe.vue'
import Provider from './Provider.vue'

function mountPagination(props: PaginationProps & Record<string, any> = {}) {
  const { host, state } = mountVapor(Pagination, { total: 200, locale: enUS, ...props })
  const query = (selector: string) => host.querySelector<HTMLElement>(`.vc-pagination-${selector}`)!
  return {
    host,
    state,
    query,
    pages: () => Array.from(host.querySelectorAll('.vc-pagination-item, [class*=jump-]'))
      .map(li => li.classList.contains('vc-pagination-item-active') ? `<${li.textContent}>` : li.textContent || '…')
      .join(' '),
    click: async (selector: string) => {
      query(selector).click()
      await nextTick()
    },
  }
}

function attrs(node: Element) {
  return Object.fromEntries(Array.from(node.attributes, ({ name, value }) => [name, value]))
}

function press(target: Element, key: string, keyCode: number, type = 'keydown') {
  const event = new KeyboardEvent(type, { key, keyCode, bubbles: true, cancelable: true } as any)
  target.dispatchEvent(event)
  return event
}

function element(tag: string, text: unknown, attrs: Record<string, any> = {}) {
  const node = document.createElement(tag)
  node.textContent = String(text)
  for (const key in attrs)
    node.setAttribute(key, attrs[key])
  return node
}

describe('pagination in a plain Vapor app', () => {
  it('renders, changes the page and keeps its elements', async () => {
    const onChange = vi.fn()
    const { pages, click, query } = mountPagination({ onChange })
    expect(pages()).toBe('<1> 2 3 4 5 … 20')
    const fifth = query('item-5 a')
    expect(attrs(fifth)).toEqual({ 'rel': 'nofollow', 'role': 'button', 'aria-label': 'Page 5', 'tabindex': '0' })
    fifth.focus()
    await click('item-5 a')
    expect(pages()).toBe('1 … 4 <5> 6 … 20')
    expect(query('item-5 a')).toBe(fifth)
    expect(document.activeElement).toBe(fifth)
    expect(fifth.getAttribute('aria-current')).toBe('page')

    const next = query('next button')
    next.focus()
    const jumpNext = query('jump-next button')
    await click('next button')
    await click('jump-next button')
    expect(query('jump-next button')).toBe(jumpNext)
    expect(document.activeElement).toBe(next)
    expect(press(query('item-20 a'), 'Enter', 13).defaultPrevented).toBe(true)
    await nextTick()
    expect(pages()).toBe('1 … 16 17 18 19 <20>')
    expect(attrs(next)).toEqual({ 'type': 'button', 'tabindex': '-1', 'class': 'vc-pagination-item-link', 'title': 'Next Page', 'role': 'button', 'aria-label': 'Next Page', 'aria-disabled': 'true', 'disabled': '' })
    expect(onChange.mock.calls).toEqual([[5, 10], [6, 10], [11, 10], [20, 10]])
  })

  it('follows its props', async () => {
    const { host, state, pages, query, click } = mountPagination({ 'current': 2, 'total': 50, 'data-a': '1', 'class': 'x', 'style': { color: 'red' } })
    const root = host.firstElementChild as HTMLElement
    expect(root.className).toBe('vc-pagination x')
    await click('item-4 a')
    expect(pages()).toBe('1 <2> 3 4 5')
    Object.assign(state, { current: 4, disabled: true, class: 'y', style: undefined, classNames: { item: 'own' }, prefixCls: 'my' })
    delete state['data-a']
    await nextTick()
    expect(root.className).toBe('my y my-disabled')
    expect(root.style.color).toBe('')
    expect(root.hasAttribute('data-a')).toBe(false)
    expect(root.getAttribute('aria-disabled')).toBe('true')
    const active = host.querySelector('.my-item-active')!
    expect(attrs(active)).toEqual({ title: '4', class: 'my-item my-item-4 my-item-active own' })
    expect(attrs(active.firstElementChild!)).toEqual({ 'rel': 'nofollow', 'role': 'button', 'aria-label': 'Page 4', 'aria-current': 'page', 'aria-disabled': 'true', 'tabindex': '-1' })
    Object.assign(state, { total: 5, hideOnSinglePage: true })
    await nextTick()
    expect(host.querySelector('*')).toBeNull()
    Object.assign(state, { total: 40, prefixCls: undefined, disabled: false })
    await nextTick()
    expect(pages()).toBe('1 2 3 <4>')
    expect(query('next button').hasAttribute('disabled')).toBe(true)
  })

  it('gives the semantics to a DOM node, and the focus to the one that replaces it', async () => {
    const onClick = vi.fn((event: Event) => event.stopPropagation())
    const onChange = vi.fn()
    const itemRender = vi.fn((page: number, type: string, node: any) => {
      if (type === 'next')
        return element('a', 'Next', { href: `#${page}` })
      if (page === 3)
        return element('span', 3, { disabled: '' })
      if (page === 4) {
        const own = element('i', 4, { 'aria-label': 'own' })
        own.addEventListener('click', onClick)
        return own
      }
      return type === 'page' ? element('button', page) : node
    })
    const { query, click } = mountPagination({ itemRender: itemRender as any, onChange })
    expect(attrs(query('item-1 button'))).toEqual({ 'role': 'button', 'aria-label': 'Page 1', 'aria-current': 'page', 'tabindex': '0', 'type': 'button' })
    expect(attrs(query('item-3 span'))).toEqual({ 'disabled': '', 'role': 'button', 'aria-label': 'Page 3', 'aria-disabled': 'true', 'tabindex': '-1' })
    expect(attrs(query('item-4 i'))).toEqual({ 'aria-label': 'own', 'role': 'button', 'tabindex': '0' })
    // The listener of the node comes first, and may stop the event
    await click('item-4 i')
    await click('item-3 span')
    query('item-2').click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
    // A native control makes a click of the key by itself
    press(query('item-2 button'), 'Enter', 13)
    expect(onChange).not.toHaveBeenCalled()

    const next = query('next a')
    expect(attrs(next)).toEqual({ 'href': '#2', 'aria-label': 'Next Page', 'tabindex': '0' })
    next.focus()
    await click('next a')
    expect(query('next a')).not.toBe(next)
    expect(query('next a').getAttribute('href')).toBe('#3')
    expect(document.activeElement).toBe(query('next a'))
    // The default node is a new one too, as the function gets another page
    const prev = query('prev button')
    prev.focus()
    await click('prev button')
    expect(document.activeElement).toBe(query('prev button'))
    expect(onChange.mock.calls).toEqual([[2, 10], [1, 10]])
    itemRender.mockClear()
    await click('item-5 button')
    expect(itemRender.mock.calls.filter(([, type]) => type === 'page').map(([page]) => page)).toEqual([6])
  })

  it('lets the list item act for components and text', async () => {
    const onChange = vi.fn()
    const onMount = vi.fn()
    const onUnmount = vi.fn()
    const { state, query, click } = mountPagination({
      onChange,
      total: 30,
      itemRender: (page, type, node: any) => {
        if (type === 'prev')
          return 'back'
        return type === 'next' ? [node, 'more'] : createNode(Probe, () => ({ text: `p${page}`, onMount, onUnmount })) as any
      },
    })
    expect(attrs(query('item-2'))).toEqual({ 'title': '2', 'class': 'vc-pagination-item vc-pagination-item-2', 'tabindex': '0', 'aria-label': 'Page 2' })
    expect(attrs(query('item-2 em'))).toEqual({ class: 'probe' })
    expect(query('item-2').textContent).toBe('p2')
    expect(query('next').textContent).toBe('more')
    expect(onMount).toHaveBeenCalledTimes(3)
    await click('item-2 em')
    press(query('item-3'), ' ', 32)
    await nextTick()
    await click('prev')
    expect(onChange.mock.calls).toEqual([[2, 10], [3, 10], [2, 10]])
    state.disabled = true
    await nextTick()
    expect(query('item-1').getAttribute('tabindex')).toBe('-1')
    await click('item-1 em')
    expect(press(query('item-1'), 'Enter', 13).defaultPrevented).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onMount).toHaveBeenCalledTimes(3)
    state.itemRender = undefined
    await nextTick()
    expect(onUnmount).toHaveBeenCalledTimes(3)
    expect(query('item-1 a').getAttribute('aria-disabled')).toBe('true')
    state.itemRender = () => null
    await nextTick()
    expect(query('item-1')).toBeNull()
    expect(query('prev')).toBeNull()
  })

  it('renders the components of functions below itself', async () => {
    const node = () => createNode(Injected) as any
    const { host, state } = mountVapor(Provider, { is: Pagination, text: 'given', total: 200, itemRender: node })
    const texts = () => Array.from(host.querySelectorAll('.vc-pagination > li:not([class*=options])'), li => li.textContent)
    expect(texts()).toEqual(Array.from({ length: 9 }).fill('given'))
    state.defaultCurrent = undefined
    host.querySelector<HTMLElement>('.vc-pagination-next')!.click()
    await nextTick()
    state.itemRender = () => node()
    state.locale = enUS
    await nextTick()
    expect(texts()).toEqual(Array.from({ length: 9 }).fill('given'))
    Object.assign(state, { itemRender: undefined, prevIcon: node, jumpNextIcon: node })
    await nextTick()
    expect(texts()).toEqual(['given', '1', '2', '3', '4', '5', 'given', '20', ''])
  })

  it('drops what a function made for an item that is not there', async () => {
    const { state, click } = mountPagination({ itemRender: (_page, type, node) => type === 'prev' ? null as any : node })
    for (let i = 0; i < 10; i++)
      await click('next button')
    const title = vi.fn(() => 'Back')
    state.locale = Object.defineProperty({ ...enUS }, 'prev_page', { get: title })
    await nextTick()
    // For the default node of now, not for those of the pages before
    expect(title.mock.calls.length).toBeLessThan(5)
  })

  it('makes the content of an item anew when it comes back', async () => {
    const jumpNextIcon: any = vi.fn((props: any) => `next ${props.showLessItems}`)
    const { state, query, click } = mountPagination({ defaultCurrent: 10, jumpNextIcon })
    await click('item-20 a')
    await click('jump-prev button')
    await click('item-1 a')
    expect(query('jump-prev')).toBeNull()
    await click('jump-next')
    expect(query('jump-next').textContent).toBe('next undefined')
    Object.assign(state, { showLessItems: true, locale: { ...enUS, prev_3: 'Back' } })
    await nextTick()
    expect(attrs(query('jump-prev button'))).toMatchObject({ 'title': 'Back', 'aria-label': 'Back' })
    expect(query('jump-next').textContent).toBe('next true')
  })

  it('unmounts the components in an item that goes', async () => {
    const onMount = vi.fn()
    const onUnmount = vi.fn()
    const itemRender = vi.fn((_page: number, type: string, node: any) => type === 'jump-next' ? createNode(Probe, () => ({ text: type, onMount, onUnmount })) : node)
    const { state, query, click } = mountPagination({ itemRender, defaultCurrent: 10 })
    await click('item-20 a')
    expect(onUnmount).toHaveBeenCalledTimes(1)
    await click('item-1 a')
    expect(query('jump-prev')).toBeNull()
    expect(onMount).toHaveBeenCalledTimes(2)
    await click('jump-next')
    state.locale = { ...enUS, prev_5: 'Back' }
    await nextTick()
    expect(attrs(query('jump-prev button'))).toMatchObject({ 'title': 'Back', 'aria-label': 'Back' })

    Object.assign(state, { hideOnSinglePage: true, total: 1 })
    await nextTick()
    expect(query('next')).toBeNull()
    expect(onUnmount).toHaveBeenCalledTimes(onMount.mock.calls.length)
    Object.assign(state, { total: 500, locale: { ...enUS, next_page: 'Forth' } })
    await nextTick()
    expect(attrs(query('next button'))).toMatchObject({ 'title': 'Forth', 'aria-label': 'Forth' })
    expect(onMount).toHaveBeenCalledTimes(onUnmount.mock.calls.length + 1)

    itemRender.mockClear()
    itemRender.mockImplementation((_page, type, node) => type === 'page' ? node : null)
    state.itemRender = (...args: [any, any, any]) => itemRender(...args)
    await nextTick()
    expect(query('jump-next')).toBeNull()
    expect(itemRender.mock.calls.filter(([, type]) => type === 'jump-next')).toHaveLength(1)
  })

  it('takes DOM nodes and functions as icons', async () => {
    const icon = element('button', 'mine', { 'tabindex': '-1', 'aria-label': 'own' })
    const nextIcon = vi.fn((props: any) => `${props.total} ${props.disabled}`)
    const { state, query, click } = mountPagination({ prevIcon: icon as any, nextIcon: nextIcon as any, total: 20 })
    expect(query('prev').firstElementChild).toBe(icon)
    expect(icon.getAttribute('aria-disabled')).toBe('true')
    expect(query('next').textContent).toBe('20 false')
    await click('next')
    expect(query('next').textContent).toBe('20 true')
    expect(icon.hasAttribute('aria-disabled')).toBe(false)
    expect(icon.hasAttribute('disabled')).toBe(false)
    expect(nextIcon).toHaveBeenCalledTimes(2)

    // The same node again, and nothing of its first use counts as its own
    icon.focus()
    state.itemRender = (_page: number, _type: string, node: any) => node
    state.locale = { ...enUS, prev_page: 'Back' }
    await nextTick()
    expect(query('prev').firstElementChild).toBe(icon)
    expect(document.activeElement).toBe(icon)
    expect(icon.getAttribute('aria-label')).toBe('own')
    state.prevIcon = undefined
    await nextTick()
    expect(query('prev button').getAttribute('aria-label')).toBe('Back')
    expect(query('prev button').title).toBe('Back')
  })

  it('has a size changer, a quick jumper and a total', async () => {
    const onChange = vi.fn()
    const onShowSizeChange = vi.fn()
    const sizeChangerRender = vi.fn((info: any) => {
      const select = element('select', '', { 'aria-label': info['aria-label'], 'class': info.className }) as HTMLSelectElement
      for (const { label, value } of info.options)
        select.append(element('option', label, { value }))
      select.value = String(info.size)
      select.addEventListener('change', () => info.onSizeChange(select.value))
      return select as any
    })
    const { host, query, pages } = mountPagination({
      onChange,
      onShowSizeChange,
      sizeChangerRender,
      showQuickJumper: { goButton: true },
      showTotal: (total, range) => `${range.join('-')} of ${total}`,
    })
    const select = () => query('options-size-changer') as HTMLSelectElement
    const input = query('options-quick-jumper input') as HTMLInputElement
    expect(query('options').textContent).toBe('10 / page20 / page50 / page100 / pageGo toPageconfirm')
    input.value = '20'
    input.dispatchEvent(new Event('input'))
    query('options-quick-jumper-button').click()
    await nextTick()
    expect(query('total-text').textContent).toBe('191-200 of 200')
    await nextTick()
    expect(input.value).toBe('')
    // It has not read anything that changes with the page
    expect(sizeChangerRender).toHaveBeenCalledTimes(1)

    select().value = '50'
    select().dispatchEvent(new Event('change'))
    await nextTick()
    expect(pages()).toBe('1 2 3 <4>')
    expect(select().value).toBe('50')
    expect(onShowSizeChange.mock.calls).toEqual([[20, 50]])
    expect(onChange.mock.calls).toEqual([[20, 10], [4, 50, { recommendPage: 4 }]])
    expect(host.querySelectorAll('select')).toHaveLength(1)
  })

  it('has a simple mode', async () => {
    const { host, state, query, click } = mountPagination({ simple: true, showQuickJumper: { goButton: 'go' } })
    const input = query('simple-pager input') as HTMLInputElement
    input.value = '7'
    press(input, '7', 55, 'keyup')
    query('options-quick-jumper li span').click()
    await nextTick()
    expect(query('simple-pager').title).toBe('7/20')
    expect(query('options-quick-jumper li').title).toBe('Go to7/20')
    await click('next button')
    expect(input.value).toBe('8')
    state.simple = { readOnly: true }
    await nextTick()
    expect(query('simple-pager').textContent).toBe('8/20')
    state.simple = false
    await nextTick()
    expect(host.querySelectorAll('.vc-pagination-item')).toHaveLength(5)
  })
})
