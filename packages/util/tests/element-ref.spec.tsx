import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, effectScope, h, nextTick, shallowRef } from 'vue'
import { createElementRef } from '../src/vnode'

describe('createElementRef', () => {
  const tag = shallowRef('i')
  const Child = defineComponent({
    setup(_, { expose }) {
      const root = shallowRef<HTMLElement>()
      expose({ nativeElement: root })
      return () => h(tag.value, { ref: root })
    },
  })

  it('follows the exposed element without rendering the owner of the ref again', async () => {
    tag.value = 'i'
    const apply = vi.fn()
    const setRef = createElementRef(element => apply(element?.tagName))
    const render = vi.fn(() => h(Child, { ref: setRef }))
    const wrapper = mount(defineComponent({ setup: () => render }))
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith('I')

    tag.value = 'b'
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith('B')
    expect(render).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith(undefined)
  })

  it('outlives the scope that the app was mounted in', async () => {
    tag.value = 'i'
    const apply = vi.fn()
    const setRef = createElementRef(element => apply(element?.tagName))
    const app = createApp({ render: () => h(Child, { ref: setRef }) })
    const scope = effectScope()
    scope.run(() => app.mount(document.createElement('div')))
    expect(apply).toHaveBeenLastCalledWith('I')

    scope.stop()
    tag.value = 'b'
    await nextTick()
    expect(apply).toHaveBeenLastCalledWith('B')
    app.unmount()
  })

  it('applies a plain element at once', () => {
    const apply = vi.fn()
    const setRef = createElementRef(apply)
    const wrapper = mount(defineComponent({ setup: () => () => h('i', { ref: setRef }) }))
    expect(apply).toHaveBeenCalledTimes(1)
    expect(apply.mock.calls[0]![0]).toBe(wrapper.element)
  })
})
