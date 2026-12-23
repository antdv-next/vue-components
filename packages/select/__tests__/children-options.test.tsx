import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Select, { OptGroup, Option } from '../src'

const labels = () => [...document.querySelectorAll('.vc-select-item-option-content')].map(node => node.textContent)
const optionNodes = () => [...document.querySelectorAll<HTMLElement>('.vc-select-item-option')]

// Vapor has no vnodes to read, so `options` is the only way there
describe.skipIf((Select as any).__vapor)('select options from children', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('updates the text and disabled state of an option that keeps its value', async () => {
    const list = ref([{ id: 1, name: 'one', off: false }])
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <Select open value={1} virtual={false} onChange={onChange}>
        {list.value.map(item => <Option key={item.id} value={item.id} disabled={item.off}>{item.name}</Option>)}
      </Select>
    ), { attachTo: document.body })
    await nextTick()
    expect(labels()).toEqual(['one'])

    list.value = [{ id: 1, name: 'uno', off: true }, { id: 2, name: 'dos', off: true }]
    await nextTick()
    expect(labels()).toEqual(['uno', 'dos'])
    expect(wrapper.find('.vc-select-content').text()).toContain('uno')
    optionNodes()[1].click()
    expect(onChange).not.toHaveBeenCalled()

    list.value = [{ id: 1, name: 'uno', off: true }, { id: 2, name: 'dos', off: false }]
    await nextTick()
    optionNodes()[1].click()
    expect(onChange).toHaveBeenCalledWith(2, expect.anything())
    wrapper.unmount()
  })

  it('reads a bare `disabled` as true', async () => {
    const wrapper = mount(() => (
      <Select open virtual={false}>
        <Option value="1" {...{ disabled: '' }}>one</Option>
      </Select>
    ), { attachTo: document.body })
    await nextTick()
    expect(optionNodes()[0].className).toContain('-disabled')
    wrapper.unmount()
  })

  it('renders and updates the options of a group', async () => {
    const list = ref(['one'])
    const wrapper = mount(() => (
      <Select open virtual={false}>
        <OptGroup label="Group">
          {list.value.map(item => <Option key={item} value={item}>{item}</Option>)}
        </OptGroup>
        <Option value="last">last</Option>
      </Select>
    ), { attachTo: document.body })
    await nextTick()
    expect(document.querySelector('.vc-select-item-group')?.textContent).toBe('Group')
    expect(labels()).toEqual(['one', 'last'])
    list.value = ['one', 'two']
    await nextTick()
    expect(labels()).toEqual(['one', 'two', 'last'])
    wrapper.unmount()
  })
})
