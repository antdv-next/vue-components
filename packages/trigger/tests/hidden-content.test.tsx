import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, reactive, Teleport } from 'vue'
import Trigger from '../src'

describe('hidden popup content', () => {
  const flush = () => new Promise(resolve => setTimeout(resolve, 60))
  let wrapper: ReturnType<typeof mount> | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
  })

  // A confirm dialog written next to a menu item outlives the dropdown it is in.
  it('keeps updating what the content teleports elsewhere', async () => {
    const state = reactive({ popup: true, dialog: false })
    wrapper = mount({
      render: () => h(Trigger as any, {
        popupVisible: state.popup,
        popup: h('div', [h(Teleport, { to: 'body' }, state.dialog ? [h('p', 'dialog')] : [])]),
      }, () => h('i')),
    }, { attachTo: document.body, global: { stubs: { transition: false, teleport: false } } })
    await flush()

    state.popup = false
    await flush()
    expect(document.querySelector<HTMLElement>('.vc-trigger-popup')!.style.display).toBe('none')

    state.dialog = true
    await flush()
    expect(document.querySelector('p')).not.toBeNull()

    state.dialog = false
    await flush()
    expect(document.querySelector('p')).toBeNull()
  })
})
