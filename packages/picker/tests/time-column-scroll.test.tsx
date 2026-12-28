import { mount } from '@vue/test-utils'
import dayjs from 'dayjs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, KeepAlive, nextTick, ref } from 'vue'
import { PickerPanel } from '../src'
import generateConfig from '../src/generate/dayjs'
import enUS from '../src/locale/en_US'

// react-component/picker#1024
describe('time column change on scroll', () => {
  let visible = true

  beforeEach(() => {
    visible = true
    vi.useFakeTimers()
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(() => visible ? document.body : null)
    // Like a browser, a detached or hidden cell has no offset
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return this.isConnected && this.tagName === 'LI'
        ? Array.from(this.parentNode!.children).indexOf(this) * 30
        : 0
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  async function flush() {
    await nextTick()
    vi.advanceTimersByTime(1000)
    await nextTick()
  }

  function renderPanel() {
    const onChange = vi.fn()
    const show = ref(true)
    const Panel = defineComponent(() => () => (
      <PickerPanel
        {...{
          generateConfig,
          locale: enUS,
          picker: 'time',
          defaultValue: dayjs('1990-09-03 05:00:00'),
          showTime: { changeOnScroll: true },
          changeOnScroll: true,
          onChange,
        } as any}
      />
    ))
    const wrapper = mount(
      defineComponent(() => () => <KeepAlive>{show.value ? <Panel /> : null}</KeepAlive>),
      { attachTo: document.body },
    )
    const column = () => document.querySelector<HTMLUListElement>('.vc-picker-time-panel-column')!
    const scroll = (ul: HTMLUListElement, scrollTop: number) => {
      ul.scrollTop = scrollTop
      ul.dispatchEvent(new Event('scroll'))
    }
    return { wrapper, show, onChange, column, scroll }
  }

  it('is not locked after the column was hidden for too long to sync', async () => {
    visible = false
    const { wrapper, onChange, column, scroll } = renderPanel()
    await flush()

    visible = true
    scroll(column(), 60)
    await flush()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].hour()).toBe(2)
    wrapper.unmount()
  })

  it.each(['before', 'after'])('keeps the value when the scroll arrives %s KeepAlive hides', async (timing) => {
    const { wrapper, show, onChange, column, scroll } = renderPanel()
    await flush()
    const ul = column()

    if (timing === 'before') {
      scroll(ul, 60)
    }
    show.value = false
    await nextTick()
    if (timing === 'after') {
      scroll(ul, 60)
    }
    await flush()
    expect(onChange).not.toHaveBeenCalled()

    show.value = true
    await flush()
    // Back on the selected hour
    expect(column().scrollTop).toBe(150)

    scroll(column(), 60)
    await flush()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0].hour()).toBe(2)
    wrapper.unmount()
  })

  it('ignores a scroll delivered after unmount', async () => {
    const { wrapper, onChange, column, scroll } = renderPanel()
    await flush()
    const ul = column()
    wrapper.unmount()
    scroll(ul, 60)
    expect(() => vi.advanceTimersByTime(1000)).not.toThrow()
    expect(onChange).not.toHaveBeenCalled()
  })
})
