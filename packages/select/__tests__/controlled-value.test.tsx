import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Select from '../src/Select'

const options = [{ value: 'jack', label: 'Jack' }, { value: 'lucy', label: 'Lucy' }]

async function flushSelect() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

describe('controlled selection', () => {
  it.each([
    { name: 'single', props: { value: 'jack' }, requested: 'lucy', expected: ['Jack'] },
    { name: 'multiple', props: { mode: 'multiple' as const, value: ['jack'] }, requested: ['jack', 'lucy'], expected: ['Jack'] },
    { name: 'tags', props: { mode: 'tags' as const, value: ['jack'] }, requested: ['jack', 'lucy'], expected: ['Jack'] },
    { name: 'labelInValue', props: { value: { value: 'jack', label: 'Jack' }, labelInValue: true }, requested: { value: 'lucy', label: 'Lucy' }, expected: ['Jack'] },
  ])('keeps $name selection until the parent accepts a change', async ({ props, requested, expected }) => {
    const onChange = vi.fn()
    const wrapper = mount(Select, { props: { options, virtual: false, open: true, ...props, onChange }, attachTo: document.body })
    try {
      await flushSelect()
      const lucy = document.querySelector('.vc-select-item-option[title="Lucy"]') as HTMLElement
      lucy.click()
      await flushSelect()

      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0]![0]).toEqual(requested)
      const selector = 'mode' in props ? '.vc-select-selection-item-content' : '.vc-select-content-has-value'
      expect(wrapper.findAll(selector).map(node => node.text())).toEqual(expected)
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([
    { name: 'single', props: { value: 'jack' }, requested: undefined },
    { name: 'multiple', props: { mode: 'multiple' as const, value: ['jack'] }, requested: [] },
  ])('keeps $name selection when a clear request is rejected', async ({ props, requested }) => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    const wrapper = mount(Select, { props: { options, ...props, allowClear: true, onChange, onClear }, attachTo: document.body })
    try {
      await wrapper.find('.vc-select-clear').trigger('click')
      await flushSelect()

      expect(onClear).toHaveBeenCalledTimes(1)
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(onChange.mock.calls[0]![0]).toEqual(requested)
      const selector = 'mode' in props ? '.vc-select-selection-item-content' : '.vc-select-content-has-value'
      expect(wrapper.findAll(selector).map(node => node.text())).toEqual(['Jack'])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps a controlled numeric zero selected', async () => {
    const wrapper = mount(Select, { props: { value: 0, open: true, virtual: false, options: [{ value: 0, label: 'Zero' }, { value: 1, label: 'One' }] }, attachTo: document.body })
    try {
      await flushSelect()
      ;(document.querySelector('.vc-select-item-option[title="One"]') as HTMLElement).click()
      await flushSelect()
      expect(wrapper.find('.vc-select-content-has-value').text()).toBe('Zero')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('honors controlled null over defaultValue and applies later parent updates', async () => {
    const wrapper = mount(Select, { props: { value: null, defaultValue: 'jack', options } })
    try {
      expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)
      await wrapper.setProps({ value: 'lucy' })
      expect(wrapper.find('.vc-select-content-has-value').text()).toBe('Lucy')
      await wrapper.setProps({ value: null })
      expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('applies a change accepted by the parent', async () => {
    const value = ref('jack')
    const wrapper = mount(defineComponent(() => () => h(Select, {
      value: value.value,
      options,
      open: true,
      virtual: false,
      onChange: (next) => { value.value = next },
    })), { attachTo: document.body })
    try {
      await flushSelect()
      ;(document.querySelector('.vc-select-item-option[title="Lucy"]') as HTMLElement).click()
      await flushSelect()
      expect(value.value).toBe('lucy')
      expect(wrapper.find('.vc-select-content-has-value').text()).toBe('Lucy')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('clears when the parent sets undefined without restoring the default', async () => {
    const wrapper = mount(Select, { props: { value: 'jack', defaultValue: 'lucy', options } })
    try {
      await wrapper.setProps({ value: undefined })
      expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('allows uncontrolled selection and clearing from defaultValue', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Select, { props: { defaultValue: 'jack', options, open: true, virtual: false, allowClear: true, onChange }, attachTo: document.body })
    try {
      await flushSelect()
      ;(document.querySelector('.vc-select-item-option[title="Lucy"]') as HTMLElement).click()
      await flushSelect()
      expect(wrapper.find('.vc-select-content-has-value').text()).toBe('Lucy')
      await wrapper.find('.vc-select-clear').trigger('click')
      await flushSelect()
      expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)
      expect(onChange).toHaveBeenCalledTimes(2)
    }
    finally {
      wrapper.unmount()
    }
  })
})
