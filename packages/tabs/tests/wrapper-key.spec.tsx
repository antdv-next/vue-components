import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Tabs from '../src'

const items = [{ key: '1', label: 'One' }, { key: '2', label: 'Two' }]

describe('tabs custom nodes', () => {
  it('keep the key they were created with', async () => {
    const barKey = ref('a')
    const tabKey = ref('a')
    const wrapper = mount(() => (
      <Tabs
        {...{ items } as any}
        renderTabBar={(props: any, TabNavList: any) => (
          <div key={barKey.value} class="bar">
            {h(TabNavList, { ...props, children: (node: any) => <i key={tabKey.value} class="cell">{node}</i> })}
          </div>
        )}
      />
    ))
    const bar = wrapper.find('.bar').element
    const cell = wrapper.find('.cell').element

    tabKey.value = 'b'
    await nextTick()
    expect(wrapper.find('.bar').element).toBe(bar)
    expect(wrapper.find('.cell').element).not.toBe(cell)

    barKey.value = 'b'
    await nextTick()
    expect(wrapper.find('.bar').element).not.toBe(bar)
    wrapper.unmount()
  })
})
