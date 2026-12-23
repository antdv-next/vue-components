import type { Ref } from 'vue'
import type { TriggerContextProps, UniqueContextProps } from '../src/context'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as vue from 'vue'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Trigger, { UniqueProvider } from '../src'

async function loadDuplicatedModules() {
  // Only the package is duplicated, not Vue itself
  vi.doMock('vue', () => vue)
  const providerModule = await import('../src/context')
  vi.resetModules()
  const consumerModule = await import('../src/context')

  // Simulate parent and child triggers resolving different copies of `@v-c/trigger`
  expect(consumerModule).not.toBe(providerModule)

  return { providerModule, consumerModule }
}

describe('trigger context', () => {
  // https://github.com/antdv-next/vue-components/issues/150
  it('shares the nested trigger context across duplicated module instances', async () => {
    const { providerModule, consumerModule } = await loadDuplicatedModules()

    const registerSubPopup = vi.fn()
    let injected: Ref<TriggerContextProps> | undefined

    const Consumer = defineComponent(() => {
      injected = consumerModule.useTriggerContext()
      return () => null
    })

    mount(() => h(providerModule.TriggerContextProvider, { registerSubPopup }, {
      default: () => h(Consumer),
    }))

    expect(injected).toBeDefined()
    expect(injected!.value.registerSubPopup).toBe(registerSubPopup)
  })

  it('shares the unique context across duplicated module instances', async () => {
    const { providerModule, consumerModule } = await loadDuplicatedModules()

    const show = vi.fn()
    const hide = vi.fn()
    let injected: UniqueContextProps | undefined

    const Consumer = defineComponent(() => {
      injected = consumerModule.useUniqueContext()
      return () => null
    })

    mount(() => h(providerModule.UniqueContextProvider, { show, hide }, {
      default: () => h(Consumer),
    }))

    expect(injected).toBeDefined()
    expect(injected!.show).toBe(show)
    expect(injected!.hide).toBe(hide)
  })

  it('returns undefined without a provider', async () => {
    const { useTriggerContext, useUniqueContext } = await import('../src/context')
    let triggerContext: unknown = null
    let uniqueContext: unknown = null

    mount(defineComponent(() => {
      triggerContext = useTriggerContext()
      uniqueContext = useUniqueContext()
      return () => null
    }))

    expect(triggerContext).toBeUndefined()
    expect(uniqueContext).toBeUndefined()
  })
})

describe('unique popup of an unmounted trigger', () => {
  interface Item { key: string, show: boolean, open?: boolean, delay?: number }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  const settle = async (ms = 100) => {
    for (let i = 0; i < 3; i += 1) {
      await nextTick()
      await vi.advanceTimersByTimeAsync(i ? 0 : ms)
    }
  }

  /** Text of the visible shared popup */
  const visiblePopup = () => {
    const popup = document.querySelector<HTMLElement>('.vc-trigger-popup')
    return popup && popup.style.display !== 'none' && !popup.className.includes('-hidden')
      ? popup.textContent
      : null
  }

  function mountTriggers(list: Item[]) {
    const items = reactive(list)
    const wrapper = mount(() => (
      <UniqueProvider>
        {items.map(item => item.show && (
          <Trigger
            key={item.key}
            unique
            action={['hover']}
            popupVisible={item.open}
            mouseEnterDelay={item.delay}
            mouseLeaveDelay={0.1}
            popup={<span>{item.key}</span>}
          >
            <button class={item.key} />
          </Trigger>
        ))}
      </UniqueProvider>
    ), {
      attachTo: document.body,
      // Switching the target waits for the end of the enter motion
      global: { stubs: { transition: false } },
    })
    return { items, wrapper }
  }

  it('closes when the controlled trigger unmounts', async () => {
    const { items, wrapper } = mountTriggers([{ key: 'a', show: true, open: false }])
    items[0].open = true
    await settle()
    expect(visiblePopup()).toBe('a')

    items[0].show = false
    await settle()
    expect(visiblePopup()).toBeNull()
    wrapper.unmount()
  })

  it('closes when the hovered trigger unmounts and opens for the next one', async () => {
    const { items, wrapper } = mountTriggers([{ key: 'a', show: true }, { key: 'b', show: true }])
    await wrapper.find('.a').trigger('mouseenter')
    await settle()
    expect(visiblePopup()).toBe('a')

    items[0].show = false
    await settle()
    expect(visiblePopup()).toBeNull()

    await wrapper.find('.b').trigger('mouseenter')
    await settle()
    expect(visiblePopup()).toBe('b')
    wrapper.unmount()
  })

  it('does not open when the trigger unmounts during the enter delay', async () => {
    const { items, wrapper } = mountTriggers([{ key: 'a', show: true, delay: 0.1 }])
    await wrapper.find('.a').trigger('mouseenter')
    items[0].show = false
    await settle(500)
    expect(visiblePopup()).toBeNull()
    wrapper.unmount()
  })

  it('keeps the popup another trigger took over', async () => {
    const { items, wrapper } = mountTriggers([
      { key: 'a', show: true },
      { key: 'b', show: true },
      { key: 'c', show: true, delay: 0.1 },
    ])
    await wrapper.find('.a').trigger('mouseenter')
    await settle(500)
    await wrapper.find('.b').trigger('mouseenter')
    await settle(500)
    expect(visiblePopup()).toBe('b')

    items[0].show = false
    await settle(500)
    expect(visiblePopup()).toBe('b')

    // `c` is still waiting for its enter delay
    await wrapper.find('.c').trigger('mouseenter')
    items[1].show = false
    await settle(500)
    expect(visiblePopup()).toBe('c')
    wrapper.unmount()
  })

  it('leaves the popup alone when a nested trigger unmounts', async () => {
    const state = reactive({ nested: true })
    const wrapper = mount(() => (
      <UniqueProvider>
        <Trigger
          unique
          action={['hover']}
          popup={() => (
            <div>
              outer
              {state.nested && <Trigger unique popupVisible popup="inner"><i /></Trigger>}
            </div>
          )}
        >
          <button />
        </Trigger>
      </UniqueProvider>
    ), { attachTo: document.body })
    await wrapper.find('button').trigger('mouseenter')
    await settle()
    expect(document.querySelector('.vc-trigger-popup i')).toBeTruthy()

    state.nested = false
    await settle()
    expect(document.querySelector('.vc-trigger-popup i')).toBeNull()
    expect(visiblePopup()).toBe('outer')
    wrapper.unmount()
  })

  it('opens a trigger although a closed one mounts during its enter delay', async () => {
    const { items, wrapper } = mountTriggers([
      { key: 'a', show: true, open: false, delay: 0.1 },
      { key: 'b', show: false, open: false },
    ])
    items[0].open = true
    await nextTick()
    items[1].show = true
    await settle(500)
    expect(visiblePopup()).toBe('a')

    // Its own close still works
    items[0].open = false
    await settle(500)
    expect(visiblePopup()).toBeNull()
    wrapper.unmount()
  })

  it('opens a trigger that is open from the start next to a closed one', async () => {
    const { wrapper } = mountTriggers([
      { key: 'a', show: true, open: true, delay: 0.1 },
      { key: 'b', show: true, open: false },
    ])
    await settle(500)
    expect(visiblePopup()).toBe('a')
    wrapper.unmount()
  })

  it('renders the popup of a trigger inside of another popup', async () => {
    const wrapper = mount(() => (
      <UniqueProvider>
        <Trigger
          popupVisible
          popup={(
            <Trigger unique action={['hover']} popup={<span class="inner-popup" />}>
              <button class="inner" />
            </Trigger>
          )}
        >
          <i />
        </Trigger>
      </UniqueProvider>
    ), { attachTo: document.body, global: { stubs: { transition: false } } })
    await settle()
    expect(document.querySelector('.inner-popup')).toBeNull()

    document.querySelector('.inner')!.dispatchEvent(new MouseEvent('mouseenter'))
    await settle(500)
    const popup = document.querySelector('.inner-popup')!.closest<HTMLElement>('.vc-trigger-popup')!
    expect(popup.style.display).not.toBe('none')

    document.querySelector('.inner')!.dispatchEvent(new MouseEvent('mouseleave'))
    await settle(500)
    expect(popup.style.display).toBe('none')
    wrapper.unmount()
  })
})
