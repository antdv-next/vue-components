import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { mount } from '@vue/test-utils'
import less from 'less'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Notifications from '../src/Notifications.vue'

// react-component/notification#424
describe('notification stack visibility', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.head.innerHTML = ''
  })

  it('hides notices beyond the threshold until the stack expands', async () => {
    const source = await readFile(resolve(__dirname, '../docs/index.less'), 'utf-8')
    const { css } = await less.render(source)
    const stylesheet = document.createElement('style')
    stylesheet.textContent = css
    document.head.appendChild(stylesheet)

    const wrapper = mount(Notifications, {
      props: { container: document.body, stack: { threshold: 3 } },
      attachTo: document.body,
    })
    for (let i = 0; i < 5; i += 1) {
      wrapper.vm.open({ key: `notice-${i}`, title: `Notice ${i}`, closable: true, duration: false })
    }
    await nextTick()
    await nextTick()

    const hiddenNotice = document.querySelector(
      '.vc-notification-notice:not(.vc-notification-notice-stack-in-threshold)',
    )!
    const shownNotice = document.querySelector('.vc-notification-notice-stack-in-threshold')!

    expect(getComputedStyle(hiddenNotice).visibility).toBe('hidden')
    expect(getComputedStyle(shownNotice).visibility).toBe('visible')

    document.querySelector('.vc-notification-list-content')!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()

    expect(getComputedStyle(hiddenNotice).visibility).toBe('visible')
    wrapper.unmount()
  })
})
