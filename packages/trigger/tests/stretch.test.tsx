import { _rs } from '@v-c/resize-observer'
import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Trigger from '../src'

describe('trigger stretch', () => {
  const flush = () => new Promise(resolve => setTimeout(resolve, 50))
  const VISIBLE = [20, 30, 100, 40]
  const HIDDEN = [0, 0, 0, 0]

  let targetRect = VISIBLE
  /** What `offsetParent` says: `null` for `display: none` */
  let displayed = true
  let wrapper: ReturnType<typeof mount> | undefined

  beforeEach(() => {
    targetRect = VISIBLE
    displayed = true
    // jsdom has no layout engine
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(() => displayed ? document.body : null)
    vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(...targetRect))
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  async function open(stretch: string) {
    wrapper = mount(Trigger as any, {
      attachTo: document.body,
      props: { popupVisible: true, popup: 'popup', stretch },
      slots: { default: () => h('button') },
      // The size is first read when the enter motion prepares
      global: { stubs: { transition: false } },
    })
    await flush()
    return document.querySelector<HTMLElement>('.vc-trigger-popup')!.style
  }

  /** What the browser does after the size of the target changed */
  async function resizeTarget(rect: number[], isDisplayed = true) {
    targetRect = rect
    displayed = isDisplayed
    _rs!([{ target: wrapper!.find('button').element }] as any)
    await flush()
  }

  it.each([
    ['width', 'width', '100px', '150px'],
    ['minWidth', 'minWidth', '100px', '150px'],
    ['height', 'height', '40px', '60px'],
    ['minHeight', 'minHeight', '40px', '60px'],
  ] as const)('keeps %s while the target is hidden', async (stretch, property, before, after) => {
    const style = await open(stretch)
    expect(style[property]).toBe(before)

    await resizeTarget(HIDDEN, false)
    expect(style[property]).toBe(before)

    // Follows the target again once it is shown
    await resizeTarget([20, 30, 150, 60])
    expect(style[property]).toBe(after)
  })

  it('still follows a displayed target that collapses to an empty size', async () => {
    const style = await open('minWidth')
    expect(style.minWidth).toBe('100px')

    await resizeTarget([20, 30, 0, 0])
    expect(style.minWidth).toBe('')
  })

  it('does not stretch when the target was never displayed', async () => {
    targetRect = HIDDEN
    displayed = false
    const style = await open('minWidth')
    expect(style.minWidth).toBe('')
  })
})
