// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, shallowRef } from 'vue'
import Table from '../src'

// react-component/table#1525: keep controls in the measure row out of the tab order
describe('table measure row', () => {
  it('is hidden and inert so copied title controls cannot take focus', () => {
    const wrapper = mount(Table, {
      props: {
        scroll: { x: 300, y: 100 },
        columns: [{ key: 'a', dataIndex: 'a', title: () => <input type="checkbox" class="title-check" /> }],
        data: [{ key: 1, a: 1 }],
      } as any,
    })
    const row = wrapper.find<HTMLTableRowElement>('.vc-table-measure-row')
    expect(row.exists()).toBe(true)
    expect(row.attributes('aria-hidden')).toBe('true')
    expect(row.element.hasAttribute('inert')).toBe(true)
    expect(row.element.style.visibility).toBe('hidden')
    wrapper.unmount()
  })

  it('is as wide as the titles, also when they are nodes', async () => {
    const Sorter = (props: any, { slots }: any) => h('span', { class: 'sorter' }, [props.label, slots.default?.()])
    const titleRef = shallowRef<Element | null>(null)
    const getColumns = (text: string) => [
      { key: 'a', title: text },
      { key: 'b', title: h('b', [h('i', { ref: titleRef }, text)]) },
      { key: 'c', title: h(Sorter, { label: text }, { default: () => [h('u', 'slot')] }) },
      { key: 'd', title: [h('em', text), '!'] },
      { key: 'e', title: () => h('s', text) },
      { key: 'f' },
    ]
    const text = shallowRef('one')
    const wrapper = mount(() => h(Table as any, { scroll: { x: 300 }, columns: getColumns(text.value), data: [{ key: 1 }] }))
    const texts = (selector: string) => wrapper.findAll(selector).map(cell => cell.element.textContent)
    expect(texts('.vc-table-measure-row td')).toEqual(['one', 'one', 'oneslot', 'one!', 'one', '\u00A0'])
    expect(texts('thead th')).toEqual(['one', 'one', 'oneslot', 'one!', 'one', ''])
    expect(wrapper.find('.vc-table-measure-row b > i').exists()).toBe(true)

    // The Virtual DOM gives it the copy
    if ((Table as any).__vapor)
      expect(titleRef.value).toBe(wrapper.find('thead i').element)

    text.value = 'two'
    await nextTick()
    expect(texts('.vc-table-measure-row td')).toEqual(['two', 'two', 'twoslot', 'two!', 'two', '\u00A0'])
    expect(texts('thead th')).toEqual(['two', 'two', 'twoslot', 'two!', 'two', ''])
    wrapper.unmount()
  })
})
