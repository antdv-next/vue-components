import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Cascader, { Panel } from '../src'

const options = ['a', 'b'].map(value => ({ value, label: value }))

describe('cascader with a bound value', () => {
  it.each([['Cascader', Cascader], ['Panel', Panel]])('keeps the value when the change is not handled: %s', async (_, Component: any) => {
    const onChange = vi.fn()
    const wrapper = mount(() => <Component open checkable options={options} value={[['a']]} onChange={onChange} />, { attachTo: document.body })
    await nextTick()
    const checked = () => Array.from(document.querySelectorAll('.vc-cascader-checkbox'), box => box.classList.contains('vc-cascader-checkbox-checked'))
    expect(checked()).toEqual([true, false])
    document.querySelectorAll<HTMLElement>('.vc-cascader-checkbox')[1].click()
    await nextTick()
    expect(onChange.mock.calls[0][0]).toEqual([['a'], ['b']])
    expect(checked()).toEqual([true, false])
    wrapper.unmount()
  })
})
