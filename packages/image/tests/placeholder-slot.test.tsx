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

const placeholder = '[class$="-placeholder"]'

it.each([
  ['slot', (on: boolean) => <Image src="a.png" v-slots={on ? { placeholder: () => <i>wait</i> } : {}} />],
  ['prop', (on: boolean) => <Image src="a.png" placeholder={on ? <i>wait</i> : undefined} />],
])('shows a placeholder %s that is added while the image is loading', async (_, render) => {
  const on = ref(false)
  const wrapper = mount(() => render(on.value))
  expect(wrapper.find(placeholder).exists()).toBe(false)
  on.value = true
  await nextTick()
  expect(wrapper.find(placeholder).text()).toBe('wait')
  await wrapper.find('img').trigger('load')
  expect(wrapper.find(placeholder).exists()).toBe(false)
})

it('does not show a placeholder that is added after the image is loaded', async () => {
  const on = ref(false)
  const src = ref('a.png')
  const wrapper = mount(() => <Image src={src.value} placeholder={on.value ? <i>wait</i> : undefined} />)
  await wrapper.find('img').trigger('load')
  on.value = true
  await nextTick()
  expect(wrapper.find(placeholder).exists()).toBe(false)
  src.value = 'b.png'
  await nextTick()
  expect(wrapper.find(placeholder).exists()).toBe(true)
})

it('does not render again when an image without placeholder is loaded', async () => {
  const cover = vi.fn(() => 'cover')
  const wrapper = mount(() => <Image src="a.png" v-slots={{ cover }} />)
  const count = cover.mock.calls.length
  await wrapper.find('img').trigger('load')
  expect(cover).toHaveBeenCalledTimes(count)
})
