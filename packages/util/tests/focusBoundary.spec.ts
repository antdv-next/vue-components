import type { FocusBoundaryContextProps } from '../src/Dom/focusBoundary'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

describe('focusBoundary', () => {
  // https://github.com/antdv-next/vue-components/issues/148
  it('shares the context across duplicated @v-c/util module instances', async () => {
    const providerModule = await import('../src/Dom/focusBoundary')
    vi.resetModules()
    const consumerModule = await import('../src/Dom/focusBoundary')

    // Simulate `@v-c/drawer` and `@v-c/trigger` resolving different copies
    expect(consumerModule).not.toBe(providerModule)

    const registerAllowedElement = vi.fn(() => () => {})
    let injected: FocusBoundaryContextProps | null = null

    const Consumer = defineComponent(() => {
      injected = consumerModule.useFocusBoundary()
      return () => null
    })

    const Provider = defineComponent(() => {
      providerModule.useFocusBoundaryProvider({ registerAllowedElement })
      return () => h(Consumer)
    })

    mount(Provider)

    expect(injected).not.toBeNull()
    expect(injected!.registerAllowedElement).toBe(registerAllowedElement)
  })

  it('returns null without a provider', async () => {
    const { useFocusBoundary } = await import('../src/Dom/focusBoundary')
    let injected: FocusBoundaryContextProps | null | undefined

    mount(defineComponent(() => {
      injected = useFocusBoundary()
      return () => null
    }))

    expect(injected).toBeNull()
  })
})
