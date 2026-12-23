import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { RangePicker } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

describe('range picker render count', () => {
  // The selector and its inputs skip an update only while their handlers and style stay the same
  it('does not update the inputs when only minDate changes', async () => {
    const updates: Record<string, number> = {}
    const wrapper = mount(RangePicker as any, {
      props: {
        generateConfig,
        locale: enUS,
        value: [dayjs('2024-05-10'), dayjs('2024-05-20')],
        minDate: dayjs('2024-05-01'),
      },
      global: {
        mixins: [{
          updated(this: any) {
            const name = this.$options.name
            updates[name] = (updates[name] ?? 0) + 1
          },
        }],
      },
    })
    await nextTick()
    Object.keys(updates).forEach(key => delete updates[key])

    await wrapper.setProps({ minDate: dayjs('2024-05-02') })
    // The picker itself did update
    expect(Object.keys(updates)).not.toHaveLength(0)
    expect(updates.Input).toBeUndefined()

    // A change the inputs have to show
    await wrapper.setProps({ value: [dayjs('2024-05-11'), dayjs('2024-05-20')] })
    expect(updates.Input).toBeGreaterThan(0)
    expect(wrapper.findAll('input')[0]!.element.value).toBe('2024-05-11')
    wrapper.unmount()
  })
})
