// @vitest-environment jsdom
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import ResizeObserver, { _rs } from '../src'

describe('a new element of the same size', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 20))
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function render(getChildren: () => any, props: () => Record<string, any> = () => ({})) {
    const onResize = vi.fn()
    const onBatchResize = vi.fn()
    const wrapper = mount(() => (
      <ResizeObserver.Collection onBatchResize={onBatchResize}>
        <ResizeObserver onResize={onResize} {...props()}>{getChildren()}</ResizeObserver>
      </ResizeObserver.Collection>
    ))
    /** What the browser does after an element is observed. Returns the reported elements. */
    const report = async () => {
      await nextTick()
      onResize.mockClear()
      onBatchResize.mockClear()
      _rs!(wrapper.findAll('.target').map(({ element }) => ({ target: element })) as any)
      await nextTick()
      const single = onResize.mock.calls.map(([, element]) => element)
      const batch = onBatchResize.mock.calls.flatMap(([infos]) => infos.map((info: any) => info.element))
      expect(batch).toHaveLength(single.length)
      batch.forEach((element, index) => expect(element).toBe(single[index]))
      return single
    }
    const expectReported = async () => {
      const elements = await report()
      expect(elements).toHaveLength(1)
      expect(elements[0]).toBe(wrapper.find('.target').element)
      return elements[0]
    }
    return { wrapper, report, expectReported }
  }

  it('is reported after the child was removed', async () => {
    const show = ref(true)
    const { wrapper, report, expectReported } = render(() => show.value ? <div class="target" /> : null)
    await expectReported()
    // Nothing changed
    expect(await report()).toEqual([])

    for (let i = 0; i < 2; i += 1) {
      show.value = false
      await nextTick()
      show.value = true
      await expectReported()
    }
    wrapper.unmount()
  })

  it('is reported when the key of the child changes', async () => {
    const id = ref(1)
    const { wrapper, expectReported } = render(() => <div key={id.value} class="target" />)
    const first = await expectReported()

    id.value = 2
    expect(await expectReported()).not.toBe(first)
    wrapper.unmount()
  })

  it('is reported when the child without a key becomes another element', async () => {
    const tag = ref('div')
    const { wrapper, expectReported } = render(() => h(tag.value, { class: 'target' }))
    const first = await expectReported()

    tag.value = 'span'
    expect(await expectReported()).not.toBe(first)
    wrapper.unmount()
  })

  it('is reported when one child becomes two and one again', async () => {
    const count = ref(1)
    const { wrapper, report, expectReported } = render(() => Array.from({ length: count.value }, (_, key) => <div key={key} class="target" />))
    expect(await report()).toHaveLength(1)
    count.value = 2
    expect(await report()).toHaveLength(2)
    count.value = 1
    await expectReported()
    wrapper.unmount()
  })

  it('does not report the same element again after `disabled`', async () => {
    const disabled = ref(false)
    const { wrapper, report } = render(() => <div class="target" />, () => ({ disabled: disabled.value }))
    expect(await report()).toHaveLength(1)
    disabled.value = true
    expect(await report()).toEqual([])
    disabled.value = false
    expect(await report()).toEqual([])
    wrapper.unmount()
  })
})
