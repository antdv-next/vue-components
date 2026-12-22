// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import ResizeObserver from '../src'

const isVapor = !!(ResizeObserver as any).__vapor

const ScopedParent = Object.assign(defineComponent({
  setup() {
    return () => (
      <ResizeObserver>
        <div class="resize-target" />
      </ResizeObserver>
    )
  },
}), { __scopeId: 'data-v-scoped' })

describe('scoped css id', () => {
  it('keeps a single child in the component root chain', () => {
    const wrapper = mount(ScopedParent)

    expect(wrapper.get('.resize-target').attributes('data-v-scoped')).toBeDefined()
  })

  // Vapor never does this for the content of a slot
  it.skipIf(isVapor)('passes the scope of an outer component on to the child', () => {
    const Child = defineComponent(() => () => <ResizeObserver><p /></ResizeObserver>)
    const Outer = Object.assign(defineComponent(() => () => <Child />), { __scopeId: 'data-v-outer' })
    expect(mount(Outer).get('p').attributes('data-v-outer')).toBeDefined()
  })
})
