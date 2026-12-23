import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick, reactive, shallowRef } from 'vue'
import Select, { OptGroup, Option } from '../src'

// Vapor has no vnodes to read, so `options` is the only way there
const isVapor = !!(Select as any).__vapor

/** Options which count how many times their `label` is read */
function countOptions(size: number) {
  const reads = { value: 0 }
  const options = Array.from({ length: size }, (_, index) => ({
    value: index,
    get label() {
      reads.value += 1
      return `Label ${index}`
    },
  }))
  return { reads, options }
}

function getLabels() {
  return Array.from(document.body.querySelectorAll('.vc-select-item-option-content')).map(item => item.textContent)
}

describe('select lazy options', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not process the options of a closed select without a value', async () => {
    const { reads, options } = countOptions(20)
    // Not given by `mount`, which reads all of its props
    const props = shallowRef<any>({ options })
    const wrapper = mount(() => <Select {...props.value} />, { attachTo: document.body })
    await nextTick()
    expect(reads.value).toBe(0)

    const next = countOptions(20)
    props.value = { options: next.options }
    await nextTick()
    expect(next.reads.value).toBe(0)

    props.value = { options: next.options, value: 3 }
    await nextTick()
    expect(wrapper.find('.vc-select-content').text()).toBe('Label 3')

    props.value = { options: next.options, value: 3, open: true }
    await nextTick()
    await nextTick()
    expect(getLabels().slice(0, 2)).toEqual(['Label 0', 'Label 1'])
    wrapper.unmount()
  })

  it('shows the label of the value on the first render', () => {
    const { options } = countOptions(5)
    const wrapper = mount(Select, { props: { options, value: 2 } })
    expect(wrapper.find('.vc-select-content').text()).toBe('Label 2')
    wrapper.unmount()
  })

  it.skipIf(isVapor)('prefers options over children, and children over an empty list', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: { open: true, options: [{ value: 'a', label: 'From options' }] as any },
      slots: { default: () => [<Option value="a">From children</Option>] },
    })
    await nextTick()
    expect(getLabels()).toEqual(['From options'])

    await wrapper.setProps({ options: [] })
    await nextTick()
    expect(getLabels()).toEqual(['From children'])

    await wrapper.setProps({ options: undefined })
    await nextTick()
    expect(getLabels()).toEqual(['From children'])
    wrapper.unmount()
  })

  it('knows whether the list is empty', async () => {
    const isOpen = (wrapper: any) => wrapper.find('.vc-select').classes().includes('vc-select-open')
    const options = reactive<any[]>([])
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: { open: true, options, notFoundContent: null as any },
    })
    await nextTick()
    expect(isOpen(wrapper)).toBe(false)

    options.push({ value: 'a', label: 'A' })
    await nextTick()
    expect(isOpen(wrapper)).toBe(true)

    options.pop()
    await nextTick()
    expect(isOpen(wrapper)).toBe(false)
    wrapper.unmount()

    // Filtered out
    const search = mount(Select, {
      attachTo: document.body,
      props: { open: true, showSearch: true, searchValue: 'zzz', options: [{ value: 'a' }], notFoundContent: null as any },
    })
    await nextTick()
    expect(isOpen(search)).toBe(false)
    search.unmount()
  })

  it.each([
    ['options', { options: [{ label: 'Group', options: [] }] }, {}],
    ...(isVapor ? [] : [['children', {}, { default: () => [<OptGroup label="Group" />] }] as const]),
  ])('counts a group from %s, even without options', async (_, props, slots) => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: { open: true, notFoundContent: null as any, ...props },
      slots: slots as any,
    })
    await nextTick()
    expect(wrapper.find('.vc-select').classes()).toContain('vc-select-open')
    wrapper.unmount()
  })
})
