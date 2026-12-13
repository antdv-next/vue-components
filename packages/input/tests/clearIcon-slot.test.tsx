import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import Input from '../src'

it('follows a clearIcon slot that is replaced, removed or added', async () => {
  const icon = ref<string | null>('a')
  const wrapper = mount(() => {
    const text = icon.value
    return <Input allowClear value="v" v-slots={text ? { clearIcon: () => <i>{text}</i> } : {}} />
  })
  expect(wrapper.find('i').text()).toBe('a')
  icon.value = 'b'
  await nextTick()
  expect(wrapper.find('i').text()).toBe('b')
  icon.value = null
  await nextTick()
  expect(wrapper.find('i').exists()).toBe(false)
  icon.value = 'c'
  await nextTick()
  expect(wrapper.find('i').text()).toBe('c')
})
