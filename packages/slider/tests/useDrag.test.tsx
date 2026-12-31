import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, ref, shallowRef } from 'vue'
import useDrag from '../src/hooks/useDrag'

// react-component/slider#1128
describe('useDrag', () => {
  it.each([false, true])('compares repeated drag values with editable=%s', (editable) => {
    const initial = [10, 10, 30]
    const rawValues = shallowRef(initial)
    let drag!: ReturnType<typeof useDrag>
    const wrapper = mount(defineComponent(() => {
      drag = useDrag(
        ref(document.createElement('div')),
        shallowRef('ltr'),
        rawValues,
        shallowRef(0),
        shallowRef(100),
        computed(() => (value: number) => value),
        vi.fn(),
        vi.fn(),
        computed(() => vi.fn() as any),
        shallowRef(editable),
        shallowRef(0),
        () => false,
      )
      return () => null
    }))

    const target = document.createElement('div')
    target.addEventListener('mousedown', e => drag[4](e, 0))
    const down = new MouseEvent('mousedown')
    Object.defineProperties(down, { pageX: { value: 0 }, pageY: { value: 0 } })
    target.dispatchEvent(down)

    rawValues.value = [30, 10, 10]
    expect(drag[3].value).toEqual(initial)

    rawValues.value = [30, 10]
    expect(drag[3].value).toEqual(editable ? initial : [30, 10])

    rawValues.value = [30, 30, 10]
    expect(drag[3].value).toEqual([30, 30, 10])

    document.dispatchEvent(new MouseEvent('mouseup'))
    wrapper.unmount()
  })
})
