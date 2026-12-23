import { UniqueProvider } from '@v-c/trigger'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import Tooltip from '../src'
import { cleanup, mountTooltip } from './utils'

async function settle() {
  for (let i = 0; i < 6; i += 1) {
    await nextTick()
  }
  await new Promise(resolve => setTimeout(resolve, 50))
}

const content = () => document.querySelector('.vc-tooltip')?.textContent

describe('tooltip unique', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  it('updates the content of an open controlled tooltip without re-rendering siblings', async () => {
    const title = shallowRef('original')
    const siblingRender = vi.fn(() => <i>sibling</i>)
    const Sibling = defineComponent(() => siblingRender)
    const wrapper = mount(defineComponent(() => () => (
      <UniqueProvider>
        <Sibling />
        <Tooltip unique visible overlay={title.value}><span class="target">target</span></Tooltip>
      </UniqueProvider>
    )), { attachTo: document.body })
    await settle()
    expect(content()).toBe('original')

    title.value = 'updated'
    await settle()
    expect(content()).toBe('updated')
    expect(siblingRender).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('updates the content of a hovered tooltip', async () => {
    const title = shallowRef('original')
    const wrapper = mount(defineComponent(() => () => (
      <UniqueProvider>
        <Tooltip unique overlay={title.value}><span class="target">target</span></Tooltip>
      </UniqueProvider>
    )), { attachTo: document.body })
    await settle()
    const target = wrapper.find('.target')
    await target.trigger('mouseenter')
    await target.trigger('pointerenter')
    await settle()
    expect(content()).toBe('original')

    title.value = 'updated'
    await settle()
    expect(content()).toBe('updated')
    wrapper.unmount()
  })

  it('shows the latest content when it changes during the enter delay', async () => {
    const title = shallowRef('original')
    const wrapper = mount(defineComponent(() => () => (
      <UniqueProvider>
        <Tooltip unique mouseEnterDelay={0.03} overlay={title.value}><span class="target">target</span></Tooltip>
      </UniqueProvider>
    )), { attachTo: document.body })
    await settle()
    const target = wrapper.find('.target')
    await target.trigger('mouseenter')
    await target.trigger('pointerenter')
    title.value = 'updated'
    await settle()
    await settle()
    expect(content()).toBe('updated')
    wrapper.unmount()
  })

  // In Vapor what an overlay reads has to be reactive
  it.skipIf((Tooltip as any).__vapor)('calls an overlay function again when the parent renders', async () => {
    const count = shallowRef(0)
    let text = 'one'
    const overlay = () => text
    const wrapper = mount(defineComponent(() => () => (
      <UniqueProvider>
        <Tooltip unique visible overlay={overlay} data-count={count.value}><span class="target">target</span></Tooltip>
      </UniqueProvider>
    )), { attachTo: document.body })
    await settle()
    expect(content()).toBe('one')
    text = 'two'
    count.value++
    await settle()
    expect(content()).toBe('two')
    wrapper.unmount()
  })

  it('moves the popup to another tooltip and keeps its element', async () => {
    const wrapper = mountTooltip(defineComponent(() => () => (
      <UniqueProvider>
        <Tooltip unique overlay={() => <i>a</i>}><span class="a" /></Tooltip>
        <Tooltip unique overlay="b"><span class="b" /></Tooltip>
      </UniqueProvider>
    )))
    await settle()
    const [a, b] = ['.a', '.b'].map(selector => wrapper.find(selector))
    await a.trigger('mouseenter')
    await settle()
    await settle()
    expect(content()).toBe('a')
    const container = document.querySelector('.vc-tooltip-container')
    await a.trigger('mouseleave')
    await b.trigger('mouseenter')
    await settle()
    await settle()
    expect(content()).toBe('b')
    if (!(Tooltip as any).__vapor)
      expect(document.querySelector('.vc-tooltip-container')).toBe(container)
    cleanup()
  })

  it('ignores updates of a tooltip that does not own the popup', async () => {
    const other = shallowRef('closed')
    const wrapper = mount(defineComponent(() => () => (
      <UniqueProvider>
        <Tooltip unique visible overlay="open"><span>a</span></Tooltip>
        <Tooltip unique visible={false} overlay={other.value}><span>b</span></Tooltip>
      </UniqueProvider>
    )), { attachTo: document.body })
    await settle()
    other.value = 'closed again'
    await settle()
    expect(content()).toBe('open')
    wrapper.unmount()
  })
})
