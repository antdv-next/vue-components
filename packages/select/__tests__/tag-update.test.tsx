import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import Select from '../src'

const isVapor = !!(Select as any).__vapor

function mountSelect(props: Record<string, any>) {
  const updates = vi.fn()
  const wrapper = mount(Select as any, {
    props: { mode: 'multiple', ...props },
    global: {
      mixins: [{
        updated(this: any) {
          if (this.$options.name === 'OverflowItem' && this.item) {
            updates(this.item.value)
          }
        },
      }],
    },
  })
  const tags = () => wrapper.findAll('.vc-select-selection-item').map(tag => tag.text().replace('×', ''))
  return { wrapper, updates, tags }
}

const options = Array.from({ length: 30 }, (_, index) => ({ value: index, label: `Label ${index}` }))
const values = options.map(({ value }) => value)

describe('select tag update', () => {
  it('does not update the other tags when a value is added or removed', async () => {
    const { wrapper, updates, tags } = mountSelect({ options, value: values.slice(0, 20) })
    await nextTick()

    updates.mockClear()
    await wrapper.setProps({ value: values.slice(0, 21) })
    expect(tags()).toHaveLength(21)
    expect(updates).toHaveBeenCalledTimes(0)

    await wrapper.setProps({ value: values.slice(0, 20) })
    expect(tags()).toHaveLength(20)
    expect(updates).toHaveBeenCalledTimes(0)
    wrapper.unmount()
  })

  it('updates the tags whose option changed', async () => {
    const reactiveOptions = reactive(options.slice(0, 5).map(option => ({ ...option, disabled: false })))
    const onChange = vi.fn()
    const { wrapper, updates, tags } = mountSelect({ options: reactiveOptions, value: [0, 1, 2], onChange })
    await nextTick()

    updates.mockClear()
    reactiveOptions[1].label = 'Next'
    await nextTick()
    expect(tags()).toEqual(['Label 0', 'Next', 'Label 2'])
    // A mixin does not get to the Vapor components
    expect(updates.mock.calls).toEqual(isVapor ? [] : [[1]])

    reactiveOptions[0].disabled = true
    await nextTick()
    expect(wrapper.findAll('.vc-select-selection-item-remove')).toHaveLength(2)

    await wrapper.setProps({ value: [0, 2, 1] })
    expect(tags()).toEqual(['Label 0', 'Label 2', 'Next'])
    await wrapper.findAll('.vc-select-selection-item-remove')[0].trigger('click')
    expect(onChange.mock.calls[0][0]).toEqual([0, 1])
    wrapper.unmount()
  })

  // In Vapor a render only runs again for what it has read, so that has to be reactive
  it.skipIf(isVapor)('refreshes custom renders which read state that is not reactive', async () => {
    let count = 1
    const { wrapper, tags } = mountSelect({
      options,
      value: [0],
      tagRender: ({ value }: any) => <span class="vc-select-selection-item">{`${value} of ${count}`}</span>,
    })
    expect(tags()).toEqual(['0 of 1'])
    count = 2
    await wrapper.setProps({ value: [0, 1] })
    expect(tags()).toEqual(['0 of 2', '1 of 2'])

    let icon = 'x'
    const removable = mountSelect({ options, value: [0], removeIcon: () => icon })
    icon = 'y'
    await removable.wrapper.setProps({ value: [0, 1] })
    expect(removable.tags()).toEqual(['Label 0y', 'Label 1y'])
    wrapper.unmount()
    removable.wrapper.unmount()
  })
})
