import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Pagination from '../src/index'

// react-component/pagination#743
describe('disabled pagination with a custom size changer', () => {
  it('ignores size changes until it is enabled', async () => {
    const onChange = vi.fn()
    const onShowSizeChange = vi.fn()
    const wrapper = mount(Pagination, {
      props: {
        total: 500,
        disabled: true,
        onChange,
        onShowSizeChange,
        showSizeChanger: true,
        sizeChangerRender: ({ size, onSizeChange }: any) => (
          <button type="button" class="sizer" onClick={() => onSizeChange(20)}>
            {`Size ${size}`}
          </button>
        ),
      },
    })

    await wrapper.find('.sizer').trigger('click')
    expect(onChange).not.toHaveBeenCalled()
    expect(onShowSizeChange).not.toHaveBeenCalled()
    expect(wrapper.find('.sizer').text()).toBe('Size 10')

    await wrapper.setProps({ disabled: false })
    await wrapper.find('.sizer').trigger('click')
    expect(onShowSizeChange.mock.calls[0]!.slice(0, 2)).toEqual([1, 20])
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.sizer').text()).toBe('Size 20')
    wrapper.unmount()
  })
})
