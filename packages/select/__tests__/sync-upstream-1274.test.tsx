import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Select from '../src'

// react-component/select#1274
describe('mapped values on virtual accessibility nodes', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('reports the mapped value on virtual options', async () => {
    const wrapper = mount(Select, {
      props: {
        open: true,
        virtual: true,
        value: 0,
        fieldNames: { value: 'id' },
        options: [
          { id: 0, label: 'Zero' },
          { id: 1, label: 'One' },
        ],
      },
      attachTo: document.body,
    })
    await nextTick()
    await nextTick()

    const [selected, other] = document.querySelectorAll('[role="listbox"] [role="option"]')
    expect(selected.getAttribute('aria-selected')).toBe('true')
    expect(selected.textContent).toBe('0')
    expect(other.getAttribute('aria-selected')).toBe('false')
    wrapper.unmount()
  })
})
