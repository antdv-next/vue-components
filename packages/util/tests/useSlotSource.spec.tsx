import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { computed, defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import useSlotSource from '../src/hooks/useSlotSource'

function setup() {
  let runs = 0
  const Cached = defineComponent({
    setup(_, { slots }) {
      const source = useSlotSource(slots)
      const content = computed(() => {
        void source.value
        runs++
        return slots.default?.()
      })
      return () => h('div', content.value)
    },
  })
  return { Cached, getRuns: () => runs }
}

describe('useSlotSource', () => {
  it('changes with a replaced slot function', async () => {
    const { Cached } = setup()
    const label = shallowRef('a')
    const wrapper = mount(() => <Cached>{{ default: ((text: string) => () => text)(label.value) }}</Cached>)
    label.value = 'b'
    await nextTick()
    expect(wrapper.text()).toBe('b')
  })

  it('stays the same while the parent re-renders with the same slot', async () => {
    const { Cached, getRuns } = setup()
    const tick = ref(0)
    const slot = () => 'a'
    mount(() => <Cached title={String(tick.value)}>{{ default: slot }}</Cached>)
    tick.value++
    await nextTick()
    expect(getRuns()).toBe(1)
  })

  it('follows a slot that appears and goes', async () => {
    const { Cached } = setup()
    const show = shallowRef(false)
    const wrapper = mount(() => h(Cached, null, show.value ? { default: () => 'x' } : {}))
    expect(wrapper.text()).toBe('')
    show.value = true
    await nextTick()
    expect(wrapper.text()).toBe('x')
    show.value = false
    await nextTick()
    expect(wrapper.text()).toBe('')
  })
})
