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

  it('moves between getters with the same source, together with the scroll lock', async () => {
    const first = createHost()
    const second = createHost()
    const gen = (host: HTMLElement) => () => host
    let info: any
    const wrapper = mount(PortalWrapper, {
      props: { visible: true, getContainer: gen(first) },
      slots: {
        default: (slotInfo: any) => {
          info = slotInfo
          return <mark>live</mark>
        },
      },
    })
    await wrapper.setProps({ forceRender: true })
    info.scrollLocker.lock()
    expect(first.style.overflow).toBe('hidden')

    await wrapper.setProps({ getContainer: gen(second) })
    expect([first.textContent, second.textContent]).toEqual(['', 'live'])
    expect([first.style.overflow, second.style.overflow]).toEqual(['', 'hidden'])

    info.scrollLocker.unLock()
    expect(second.style.overflow).toBe('')
    wrapper.unmount()
  })

  it('removes the class it applied, and keeps classes it does not own', async () => {
    const host = createHost()
    const wrapper = mount(PortalWrapper, {
      props: { visible: true, wrapperClassName: 'one', getContainer: () => host },
      slots: { default: () => <mark>live</mark> },
    })
    const container = host.firstElementChild!
    expect(container.className).toBe('one')

    container.classList.add('outside')
    await wrapper.setProps({ wrapperClassName: 'two three' })
    expect(container.className).toBe('outside two three')

    await wrapper.setProps({ wrapperClassName: undefined })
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

  it('keeps the open count balanced when the container changes or visible was omitted', async () => {
    const start = getOpenCount()
    const host = createHost()
    const wrapper = mount(PortalWrapper, {
      props: { visible: true, getContainer: host },
      slots: { default: () => <mark>live</mark> },
    })
    const counts = [getOpenCount() - start]
    for (const props of [{ getContainer: document.body }, { getContainer: host }, { getContainer: document.body }, { visible: false }, { visible: undefined }, { visible: false }]) {
      await wrapper.setProps(props as any)
      counts.push(getOpenCount() - start)
    }
    wrapper.unmount()
    counts.push(getOpenCount() - start)
    expect(counts).toEqual([0, 1, 0, 1, 0, 0, 0, 0])
  })
})
