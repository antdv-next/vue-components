import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Image from '../src'

// jsdom fails to load the image right away, which would end the loading state
vi.mock('../src/util', async importOriginal => ({
  ...await importOriginal<typeof import('../src/util')>(),
  isImageValid: () => new Promise(() => {}),
}))

it('follows the placeholder slot when it is removed and added while loading', async () => {
  const on = ref(true)
  const wrapper = mount(() => <Image src="a.png" v-slots={on.value ? { placeholder: () => <i>wait</i> } : {}} />)
  expect(wrapper.find('[class$="-placeholder"]').exists()).toBe(true)
  on.value = false
  await nextTick()
  expect(wrapper.find('[class$="-placeholder"]').exists()).toBe(false)
  on.value = true
  await nextTick()
  expect(wrapper.find('[class$="-placeholder"]').text()).toBe('wait')
})
