// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Table from '../src'

const columns = [{ title: 'Name', dataIndex: 'name', key: 'name' }]
const rows = ['a', 'b', 'c'].map(name => ({ key: name, name }))

describe('row hover after the rows change their order', () => {
  it('stays on the hovered position', async () => {
    const wrapper = mount(Table as any, { props: { columns, data: rows } })
    const hovered = () => wrapper.findAll('tbody td').filter(td => td.classes().some(cls => cls.endsWith('cell-row-hover'))).map(td => td.text())

    await wrapper.findAll('tbody td')[0]!.trigger('mouseenter')
    expect(hovered()).toEqual(['a'])

    await wrapper.setProps({ data: [...rows].reverse() } as any)
    await nextTick()
    expect(wrapper.findAll('tbody td').map(td => td.text())).toEqual(['c', 'b', 'a'])
    expect(hovered()).toEqual(['c'])

    await wrapper.findAll('tbody td')[2]!.trigger('mouseenter')
    expect(hovered()).toEqual(['a'])
    wrapper.unmount()
  })
})
