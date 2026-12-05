import type { Ref } from 'vue'
import type { TriggerContextProps, UniqueContextProps } from '../src/context'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

async function loadDuplicatedModules() {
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
