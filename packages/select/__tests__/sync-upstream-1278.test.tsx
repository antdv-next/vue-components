import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Select from '../src/Select'

// react-component/select#1278
describe('select token split with fieldNames', () => {
  it('uses mapped values when splitting labels from a grouped option list', async () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const wrapper = mount(Select, {
      props: {
        mode: 'multiple',
        fieldNames: { label: 'title', value: 'id', options: 'items' },
        options: [
          {
            title: 'Group',
            items: [
              { id: 0, title: 'Zero' },
              { id: 1, title: 'One', disabled: true },
              { id: 2, title: 'Two', value: 'unrelated' },
            ],
          },
        ],
        tokenSeparators: [','],
        onChange,
        onSelect,
      },
    })

    await wrapper.find('input').setValue('Zero,One,Two,Unknown')

    expect(onChange).toHaveBeenCalledWith([0, 2], expect.anything())
    expect(onSelect.mock.calls.map(([value]) => value)).toEqual([0, 2])
    wrapper.unmount()
  })
})
