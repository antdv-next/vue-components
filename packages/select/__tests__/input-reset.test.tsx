import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Select from '../src'

/** The browser has changed the element already when the search ends up unchanged. */
describe('text of the input that no search has taken over', () => {
  it.each([
    ['when closed', { open: false }],
    ['when open', { open: true }],
    ['when it closes', { defaultOpen: true }],
  ])('is gone after it was split into tags %s', async (_, props) => {
    const wrapper = mount(Select as any, { props: { mode: 'tags', tokenSeparators: [','], ...props } })
    await nextTick()
    const input = wrapper.find('input')
    await input.setValue('x,y')
    await nextTick()
    expect(wrapper.findAll('.vc-select-selection-item-content').map(node => node.text())).toEqual(['x', 'y'])
    expect(input.element.value).toBe('')
    wrapper.unmount()
  })

  it('is gone when it repeats a tag', async () => {
    const wrapper = mount(Select as any, { props: { mode: 'tags', defaultOpen: true, tokenSeparators: [','], defaultValue: ['x'] } })
    await nextTick()
    const input = wrapper.find('input')
    await input.setValue('x,')
    await nextTick()
    expect(input.element.value).toBe('')
    wrapper.unmount()
  })
})
