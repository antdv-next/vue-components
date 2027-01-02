import { mount } from '@vue/test-utils'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import List from '../List'

function genData(count: number) {
  return Array.from({ length: count }, (_, index) => ({ id: String(index) }))
}

const mocks: Record<string, () => any> = {
  offsetParent: () => document.body,
  offsetHeight: () => 20,
  clientHeight: () => 100,
}
const origins = Object.keys(mocks).map(
  name => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
)

beforeAll(() => {
  Object.entries(mocks).forEach(([name, get]) => {
    Object.defineProperty(HTMLElement.prototype, name, { get, configurable: true })
  })
})

afterAll(() => {
  origins.forEach(([name, descriptor]) => {
    if (descriptor)
      Object.defineProperty(HTMLElement.prototype, name, descriptor)
    else
      delete (HTMLElement.prototype as any)[name]
  })
})

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

async function presetList() {
  const wrapper = mount(List, {
    attachTo: document.body,
    props: { component: 'ul', data: genData(100), height: 100, itemHeight: 20, itemKey: 'id' },
    slots: {
      default: ({ item }: any) =>
        h('li', item.id),
    },
  })
  await flush()

  return { wrapper }
}

// react-component/virtual-list#406
describe('virtualList itemHeight change', () => {
  it('updates only unmeasured heights', async () => {
    const { wrapper } = await presetList()
    const filler = () =>
      (wrapper.find('.vc-virtual-list-holder').element.firstElementChild as HTMLElement).style.height
    const measured = wrapper.findAll('li').length

    expect(measured).toBeGreaterThan(0)
    expect(measured).toBeLessThan(100)
    expect(filler()).toBe('2000px')

    await wrapper.setProps({ itemHeight: 40 })
    expect(filler()).toBe(`${measured * 20 + (100 - measured) * 40}px`)

    await wrapper.setProps({ itemHeight: 20 })
    expect(filler()).toBe('2000px')
    wrapper.unmount()
  })
})
