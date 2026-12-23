import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Tour from '../src'

describe('tour render count', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  async function flush() {
    for (let i = 0; i < 10; i += 1) {
      vi.advanceTimersByTime(100)
      await nextTick()
    }
  }

  it('creates the panel once, however often the popup renders to be aligned', async () => {
    const renderPanel = vi.fn((props: any) => <i class="panel">{props.title}</i>)
    const title = ref('a')
    const wrapper = mount(() => <Tour open steps={[{ title: title.value }]} renderPanel={renderPanel} />, {
      attachTo: document.body,
    })
    await flush()
    expect(document.querySelector('.panel')?.textContent).toBe('a')
    expect(renderPanel).toHaveBeenCalledTimes(1)

    title.value = 'b'
    await flush()
    expect(document.querySelector('.panel')?.textContent).toBe('b')
    expect(renderPanel).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })
})
