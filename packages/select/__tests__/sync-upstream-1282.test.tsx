import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Select from '../src'

async function mountSelect(props: Record<string, any>) {
  const wrapper = mount(Select, { attachTo: document.body, props: { open: true, ...props } })
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
  const listboxes = document.querySelectorAll('[role="listbox"]')
  expect(listboxes).toHaveLength(1)
  return { wrapper, listbox: listboxes[0] }
}

// react-component/select#1282
describe('listbox aria-multiselectable', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it.each([
    { mode: 'multiple', virtual: true },
    { mode: 'tags', virtual: false },
  ])('exposes the $mode listbox as multiselectable (virtual: $virtual)', async ({ mode, virtual }) => {
    const { wrapper, listbox } = await mountSelect({
      mode,
      virtual,
      value: ['a', 'b'],
      options: [{ value: 'a' }, { value: 'b' }],
    })
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    wrapper.unmount()
  })

  it('exposes an empty listbox as multiselectable', async () => {
    const { wrapper, listbox } = await mountSelect({ mode: 'multiple', options: [] })
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true')
    wrapper.unmount()
  })

  it.each([[[{ value: 'a' }]], [[]]])('leaves the single mode listbox untouched', async (options) => {
    const { wrapper, listbox } = await mountSelect({ options })
    expect(listbox.hasAttribute('aria-multiselectable')).toBe(false)
    wrapper.unmount()
  })
})
