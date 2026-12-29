import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Select from '../src/Select'

// react-component/select#1269
describe('select multiple token split', () => {
  it.each([undefined, 1])(
    'skips disabled options when splitting tokens with maxCount=%s',
    async (maxCount) => {
      const onChange = vi.fn()
      const onSelect = vi.fn()
      const wrapper = mount(Select, {
        props: {
          mode: 'multiple',
          maxCount,
          tokenSeparators: [','],
          options: [
            { label: 'Disabled', value: 1, disabled: true },
            { label: 'Enabled', value: 0 },
          ],
          onChange,
          onSelect,
        },
      })

      await wrapper.find('input').setValue('Disabled,Enabled,')

      expect(onChange).toHaveBeenCalledWith([0], expect.anything())
      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith(0, expect.anything())
      wrapper.unmount()
    },
  )

  it.each([
    { type: 'array', tokenSeparators: [','] },
    { type: 'function', tokenSeparators: (input: string) => input.split(',') },
  ])('counts distinct enabled values with $type tokenSeparators', async ({ tokenSeparators }) => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const wrapper = mount(Select, {
      props: {
        mode: 'multiple',
        value: [2],
        maxCount: 2,
        tokenSeparators,
        options: [
          { label: 'Selected', value: 2 },
          { label: 'Disabled', value: 1, disabled: true },
          { label: 'Enabled', value: 0 },
          { label: 'Extra', value: 3 },
        ],
        onChange,
        onSelect,
      },
    })

    await wrapper.find('input').setValue('Selected,Disabled,Enabled,Extra')

    expect(onChange).toHaveBeenCalledWith([2, 0], expect.anything())
    expect(onSelect.mock.calls.map(([value]) => value)).toEqual([2, 0])
    wrapper.unmount()
  })
})
