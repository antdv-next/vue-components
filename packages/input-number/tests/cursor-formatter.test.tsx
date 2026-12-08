import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import InputNumber from '../src'

describe('input-number cursor with formatter', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // https://github.com/react-component/input-number/pull/652
  it('position caret before appended characters', async () => {
    const Demo = defineComponent(() => {
      const value = ref<number | null>(null)

      return () => (
        <InputNumber
          v-model:value={value.value}
          formatter={(cell: string) => `${cell}%`}
          parser={(cell?: string) => cell?.replace('%', '') ?? ''}
        />
      )
    })

    const wrapper = mount(Demo, {
      attachTo: document.body,
    })

    const input = wrapper.find('input')
    input.element.focus()
    await nextTick()

    // Simulate typing '5' at the end of the input
    input.element.value = '5'
    input.element.setSelectionRange(1, 1)
    await input.trigger('input')
    await nextTick()
    await nextTick()

    expect(input.element.value).toBe('5%')
    expect(input.element.selectionStart).toBe(1)
    expect(input.element.selectionEnd).toBe(1)

    wrapper.unmount()
  })

  it('keeps caret at end of value when formatter inserts separators while typing', async () => {
    const Demo = defineComponent(() => {
      const value = ref<number | null>(null)

      return () => (
        <InputNumber
          v-model:value={value.value}
          formatter={(cell: string) => cell.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
          parser={(cell?: string) => cell?.replace(/\s/g, '') ?? ''}
        />
      )
    })

    const wrapper = mount(Demo, {
      attachTo: document.body,
    })

    const input = wrapper.find('input')
    input.element.focus()
    await nextTick()

    // Simulate typing '1000' char by char at the end of the input
    const typed = ['1', '10', '100', '1000']
    for (const val of typed) {
      input.element.value = val
      input.element.setSelectionRange(val.length, val.length)
      await input.trigger('input')
      await nextTick()
      await nextTick()
    }

    // '1000' becomes '1 000'
    expect(input.element.value).toBe('1 000')
    expect(input.element.selectionStart).toBe(input.element.value.length)
    expect(input.element.selectionEnd).toBe(input.element.value.length)

    wrapper.unmount()
  })
})
