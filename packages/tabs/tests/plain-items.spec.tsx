import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, shallowRef, triggerRef } from 'vue'
import Tabs from '../src'

describe('tabs with plain items', () => {
  it('reads items that were changed in place when the nav changes', async () => {
    const items = shallowRef([{ key: '1', label: 'One', disabled: false }, { key: '2', label: 'Two', disabled: false }])
    const wrapper = mount(() => <Tabs {...{ items: items.value, more: { icon: 'm' } } as any} />)

    items.value[0]!.label = 'Changed'
    items.value[1]!.disabled = true
    triggerRef(items)
    await nextTick()
    expect(wrapper.findAll('[role="tab"]')[0]!.text()).toBe('Changed')
    expect(wrapper.findAll('.vc-tabs-tab')[1]!.classes()).toContain('vc-tabs-tab-disabled')
    wrapper.unmount()
  })
})
