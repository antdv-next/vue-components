import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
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

// react-component/select#1268
describe('aria-activedescendant without an active option', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('only references an active option after keyboard navigation', async () => {
    const wrapper = mount(Select, {
      props: { id: 'select', open: true, defaultActiveFirstOption: false, options: [{ value: 'A' }] },
      attachTo: document.body,
    })
    await flushSelect()

    const input = wrapper.find('input')
    expect(input.attributes('aria-activedescendant')).toBeUndefined()

    keyDown(input.element, KeyCode.DOWN)
    await flushSelect()
    expect(input.attributes('aria-activedescendant')).toBe('select_list_0')
    expect(document.getElementById('select_list_0')?.getAttribute('role')).toBe('option')
    wrapper.unmount()
  })

  it('removes the active descendant when no options remain', async () => {
    const wrapper = mount(Select, {
      props: { id: 'select', open: true, options: [{ value: 'A' }] },
      attachTo: document.body,
    })
    await flushSelect()

    const input = wrapper.find('input')
    expect(input.attributes('aria-activedescendant')).toBe('select_list_0')

    await wrapper.setProps({ options: [], notFoundContent: 'Empty' })
    await nextTick()
    expect(input.attributes('aria-expanded')).toBe('true')
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    wrapper.unmount()
  })
})
