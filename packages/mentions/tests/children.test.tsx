import { mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import Mentions, { Option } from '../src'

afterEach(() => {
  document.body.innerHTML = ''
})

// Children have no data that could be read in Vapor, where `options` is the only way. `popup.test.tsx` tests the warning.
it.skipIf((Mentions as any).__vapor)('renders the content of the options passed as children, and updates it', async () => {
  const list = ref([{ id: 'a', name: 'one' }])
  const wrapper = mount(() => (
    <Mentions defaultValue="@">
      {list.value.map(item => <Option key={item.id} value={item.id}>{item.name}</Option>)}
    </Mentions>
  ), { attachTo: document.body })
  const keyup = new KeyboardEvent('keyup', { key: '@', bubbles: true })
  Object.defineProperty(keyup, 'which', { value: 50 })
  wrapper.find('textarea').element.dispatchEvent(keyup)
  await nextTick()
  const items = () => [...document.querySelectorAll('.vc-mentions-dropdown-menu-item')].map(node => node.textContent)
  expect(items()).toEqual(['one'])
  list.value = [{ id: 'a', name: 'uno' }]
  await nextTick()
  await nextTick()
  expect(items()).toEqual(['uno'])
  wrapper.unmount()
})
