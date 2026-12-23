import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Notifications from '../src/Notifications.vue'

const { createElementRef } = vi.hoisted(() => ({ createElementRef: vi.fn() }))
vi.mock('@v-c/util/dist/vnode', async (importOriginal) => {
  const origin = await importOriginal<any>()
  createElementRef.mockImplementation(origin.createElementRef)
  return { ...origin, createElementRef }
})

describe('notification element ref', () => {
  it('is created once per notice, not with every update', async () => {
    const wrapper = mount(Notifications, { props: { container: document.body }, attachTo: document.body })
    const open = async (key: string, title: string) => {
      wrapper.vm.open({ key, title, duration: false })
      await nextTick()
      await nextTick()
    }
    await open('a', '0')
    const count = createElementRef.mock.calls.length
    for (let i = 1; i < 5; i += 1)
      await open('a', String(i))
    expect(document.body.textContent).toContain('4')
    expect(createElementRef.mock.calls.length).toBe(count)

    await open('b', 'b')
    expect(createElementRef.mock.calls.length).toBeGreaterThan(count)
    wrapper.unmount()
  })
})
