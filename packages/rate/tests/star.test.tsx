/** @vitest-environment jsdom */

import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Rate from '../src'

describe('rate star character node', () => {
  it('clones vnode character for all stars', () => {
    const wrapper = mount(Rate, {
      props: {
        count: 5,
        character: h('span', { class: 'char-vnode' }, 'x'),
      },
    })

    expect(wrapper.findAll('.char-vnode')).toHaveLength(10)
  })

  it('clones function returned vnode for first and second star layers', () => {
    const wrapper = mount(Rate, {
      props: {
        count: 5,
        character: () => h('span', { class: 'char-fn' }, 'x'),
      },
    })

    expect(wrapper.findAll('.char-fn')).toHaveLength(10)
  })
})

it('selects the whole star on Enter even when the keyboard event has a pageX', async () => {
  const onChange = vi.fn()
  const wrapper = mount(Rate, { props: { allowHalf: true, onChange } })
  const third = wrapper.findAll('li')[2]
  Object.defineProperty(third.element, 'clientWidth', { value: 40 })

  // WebKit exposes pageX on keyboard events, even without a pointer.
  const radio = third.get('[role="radio"]')
  await radio.trigger('keydown', { key: 'Enter', keyCode: 13, pageX: 0 })
  expect(onChange).toHaveBeenLastCalledWith(3)

  await radio.trigger('keydown', { key: 'Enter', keyCode: 13, pageX: 0 })
  expect(onChange).toHaveBeenLastCalledWith(0)
})
