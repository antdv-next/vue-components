import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Select from '../src'

async function flushSelect() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

function keyDown(element: HTMLElement, keyCode: number) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'which', { value: keyCode })
  Object.defineProperty(event, 'keyCode', { value: keyCode })
  element.dispatchEvent(event)
}

// react-component/select#1273
describe('keyboard navigation with mapped option values', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    ['', 'two'],
    ['tw', 'one'],
  ])('activates the mapped value on open with search %j', async (searchValue, value) => {
    const onActive = vi.fn()
    const wrapper = mount(Select, {
      props: {
        open: true,
        showSearch: true,
        searchValue,
        filterOption: false,
        value,
        fieldNames: { value: 'id' },
        options: [{ id: 'one', label: 'One' }, { id: 'two', label: 'Two' }],
        onActive,
      },
      attachTo: document.body,
    })
    await flushSelect()
    expect(onActive.mock.lastCall?.[0]).toBe('two')
    wrapper.unmount()
  })

  it('does not activate a group whose own value matches', async () => {
    const onActive = vi.fn()
    const wrapper = mount(Select, {
      props: {
        open: true,
        value: 'a',
        options: [{ value: 'a', label: 'Group', options: [{ value: 'a', label: 'A' }] }],
        onActive,
      },
      attachTo: document.body,
    })
    await flushSelect()
    expect(document.querySelector('.vc-select-item-option-active')?.textContent).toContain('A')
    wrapper.unmount()
  })

  it('navigates and deselects mapped values at maxCount', async () => {
    const onDeselect = vi.fn()
    const wrapper = mount(Select, {
      props: {
        open: true,
        mode: 'multiple',
        maxCount: 2,
        value: [1, 0],
        fieldNames: { value: 'id' },
        options: [{ id: 1, label: 'One' }, { id: 2, label: 'Two' }, { id: 0, label: 'Zero' }],
        onDeselect,
      },
      attachTo: document.body,
    })
    await flushSelect()
    const input = wrapper.find('input').element
    keyDown(input, KeyCode.DOWN)
    await flushSelect()
    keyDown(input, KeyCode.ENTER)
    await flushSelect()
    expect(onDeselect.mock.calls.map(args => args[0])).toEqual([0])
    wrapper.unmount()
  })
})
