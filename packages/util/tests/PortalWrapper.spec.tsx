import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import PortalWrapper, { getOpenCount } from '../src/PortalWrapper'

function createHost() {
  const host = document.createElement('div')
  document.body.appendChild(host)
  return host
}

describe('portalWrapper updates', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('moves the portal when getContainer changes', async () => {
    const first = createHost()
    const second = createHost()
    const wrapper = mount(PortalWrapper, {
      props: { visible: true, getContainer: () => first },
      slots: { default: () => <mark>live</mark> },
    })
    expect(first.textContent).toBe('live')

    await wrapper.setProps({ getContainer: () => second })
    expect(first.childElementCount).toBe(0)
    expect(second.textContent).toBe('live')

    wrapper.unmount()
    expect(second.childElementCount).toBe(0)
  })

  it('removes the class it applied, and keeps classes it does not own', async () => {
    const host = createHost()
    const wrapper = mount(PortalWrapper, {
      props: { visible: true, wrapperClassName: 'one', getContainer: () => host },
      slots: { default: () => <mark>live</mark> },
    })
    const container = host.firstElementChild!
    expect(container.className).toBe('one')

    await wrapper.setProps({ wrapperClassName: undefined })
    expect(container.className).toBe('')

    container.className = 'outside'
    await wrapper.setProps({ visible: false })
    expect(container.className).toBe('outside')
    wrapper.unmount()
  })

  it('counts visible changes after mount', async () => {
    const start = getOpenCount()
    const wrapper = mount(PortalWrapper, {
      props: { visible: false },
      slots: { default: () => <mark>live</mark> },
    })
    expect(getOpenCount()).toBe(start)
    await wrapper.setProps({ visible: true })
    expect(getOpenCount()).toBe(start + 1)
    await wrapper.setProps({ visible: false })
    expect(getOpenCount()).toBe(start)
    await wrapper.setProps({ visible: true })
    wrapper.unmount()
    expect(getOpenCount()).toBe(start)
  })
})
