import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import Image, { PreviewGroup } from '../src'
import { action, closed, flush, frame, mouse, press, preview, previewImg, query, touch } from './helper'

const inline = { getContainer: false as const }
const style = () => previewImg().style.transform

function openImage(config: Record<string, any> = {}) {
  const onTransform = vi.fn()
  const wrapper = mount(() => (
    <Image src="/a.png" preview={{ ...inline, open: true, onTransform, ...config } as any} />
  ), { attachTo: document.body })
  const actions = () => onTransform.mock.calls.map(([info]) => info.action)
  return { wrapper, onTransform, actions }
}

describe('preview operations', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('transforms the image with the buttons', async () => {
    const { wrapper, onTransform, actions } = openImage()
    await flush()
    const img = previewImg()
    expect(action('zoomOut').disabled).toBe(true)

    for (const type of ['flipY', 'flipX', 'rotateRight', 'rotateRight', 'rotateLeft', 'zoomIn', 'zoomIn', 'zoomOut']) {
      action(type).click()
      await frame()
    }
    expect(actions()).toEqual(['flipY', 'flipX', 'rotateRight', 'rotateRight', 'rotateLeft', 'zoomIn', 'zoomIn', 'zoomOut'])
    expect(onTransform.mock.calls.at(-1)![0].transform).toMatchObject({ flipX: true, flipY: true, rotate: 90, scale: 1.5 })
    expect(style()).toContain('scale3d(-1.5, -1.5, 1) rotate(90deg)')
    expect(action('zoomOut').disabled).toBe(false)
    // All in the same elements
    expect(previewImg()).toBe(img)
    wrapper.unmount()
  })

  it('keeps the scale between its limits', async () => {
    const { wrapper } = openImage({ minScale: 1, maxScale: 2, scaleStep: 1 })
    await flush()
    action('zoomIn').click()
    await frame()
    expect(style()).toContain('scale3d(2, 2, 1)')
    expect(action('zoomIn').disabled).toBe(true)
    expect(action('zoomIn').className).toContain('-disabled')
    previewImg().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
    await frame()
    expect(style()).toContain('scale3d(2, 2, 1)')
    previewImg().dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }))
    await frame()
    expect(style()).toContain('scale3d(1, 1, 1)')
    wrapper.unmount()
  })

  it('zooms in and back with a double click', async () => {
    const { wrapper, actions } = openImage()
    await flush()
    await mouse(previewImg(), 'dblclick', 10, 10)
    expect(style()).toContain('scale3d(1.5, 1.5, 1)')
    await mouse(previewImg(), 'dblclick', 10, 10)
    expect(style()).toContain('translate3d(0px, 0px, 0px) scale3d(1, 1, 1)'.replace('0px)', '0)'))
    expect(actions()).toEqual(['doubleClick', 'doubleClick'])
    wrapper.unmount()
  })

  it('drags the image with the main button', async () => {
    const { wrapper, actions } = openImage()
    await flush()
    await mouse(previewImg(), 'mousedown', 0, 0, { button: 2 })
    await mouse(window, 'mousemove', 50, 50)
    expect(actions()).toEqual([])

    await mouse(previewImg(), 'mousedown', 10, 10)
    expect(preview()!.classList.contains('vc-image-preview-moving')).toBe(true)
    await mouse(window, 'mousemove', 60, 40)
    expect(style()).toContain('translate3d(50px, 30px, 0)')

    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100)
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
    await mouse(window, 'mouseup', 60, 40)
    expect(preview()!.classList.contains('vc-image-preview-moving')).toBe(false)
    // Smaller than the window, so it goes back
    expect(style()).toContain('translate3d(0px, 0px, 0)')
    expect(actions()).toEqual(['move', 'dragRebound'])

    await mouse(window, 'mousemove', 90, 90)
    expect(actions()).toHaveLength(2)
    wrapper.unmount()
  })

  it('does not move when it is not movable', async () => {
    const { wrapper, actions } = openImage({ movable: false })
    await flush()
    await mouse(previewImg(), 'mousedown', 10, 10)
    await mouse(window, 'mousemove', 60, 40)
    await touch(previewImg(), 'touchstart', [0, 0])
    await touch(previewImg(), 'touchmove', [9, 9])
    expect(actions()).toEqual([])
    expect(preview()!.className).not.toContain('mov')
    wrapper.unmount()
  })

  it('moves and zooms with touches', async () => {
    const { wrapper, actions } = openImage()
    await flush()
    await touch(previewImg(), 'touchstart', [0, 0])
    // No transition while it follows the finger
    expect(previewImg().style.transitionDuration).toBe('0s')
    await touch(previewImg(), 'touchmove', [30, 20])
    expect(style()).toContain('translate3d(30px, 20px, 0)')
    await touch(previewImg(), 'touchend')
    expect(previewImg().style.transitionDuration).toBe('')

    await touch(previewImg(), 'touchstart', [0, 0], [10, 0])
    await touch(previewImg(), 'touchmove', [0, 0], [30, 0])
    expect(style()).toContain('scale3d(3, 3, 1)')
    await touch(previewImg(), 'touchmove', [0, 0], [3, 0])
    expect(style()).toContain('scale3d(0.3, 0.3, 1)'.replace('0.3, 0.3', '0.30000000000000004, 0.30000000000000004'))
    // Not smaller than `minScale` once it ends
    await touch(previewImg(), 'touchend')
    expect(style()).toContain('scale3d(1, 1, 1)')
    expect(actions()).toContain('touchZoom')
    wrapper.unmount()
  })

  it('opens with the keyboard and closes with Escape, the mask or the button', async () => {
    const onOpenChange = vi.fn()
    const wrapper = mount(() => <Image src="/a.png" preview={{ ...inline, onOpenChange } as any} />, { attachTo: document.body })
    for (const [key, close] of [
      ['Enter', () => press('Escape')],
      [' ', () => preview('mask')!.click()],
      ['Enter', () => preview('close')!.click()],
    ] as const) {
      await press('a', query('.vc-image')!)
      expect(preview()).toBeNull()
      await press(key, query('.vc-image')!)
      expect(preview()).toBeTruthy()
      close()
      await closed()
    }
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true, false, true, false])
    wrapper.unmount()
  })

  it('stays as it is while the parent controls it', async () => {
    const state = reactive({ open: false as boolean | undefined })
    const onOpenChange = vi.fn()
    const wrapper = mount(() => <Image src="/a.png" preview={{ ...inline, open: state.open, onOpenChange } as any} />, { attachTo: document.body })
    await wrapper.find('.vc-image').trigger('click')
    await flush()
    expect(preview()).toBeNull()
    expect(onOpenChange).toHaveBeenCalledWith(true)
    state.open = true
    await flush()
    expect(preview()).toBeTruthy()
    preview('close')!.click()
    await flush()
    expect(preview()).toBeTruthy()
    // Released, so it starts closed
    state.open = undefined
    await closed()
    await wrapper.find('.vc-image').trigger('click')
    await flush()
    expect(preview()).toBeTruthy()
    wrapper.unmount()
  })

  it('resets the transform when it is closed', async () => {
    const state = reactive({ open: true })
    const onTransform = vi.fn()
    const wrapper = mount(() => <Image src="/a.png" preview={{ ...inline, open: state.open, onTransform } as any} />, { attachTo: document.body })
    await flush()
    action('rotateRight').click()
    await frame()
    state.open = false
    await closed()
    expect(onTransform.mock.calls.at(-1)![0]).toMatchObject({ action: 'close', transform: { rotate: 0 } })
    state.open = true
    await flush()
    expect(style()).toContain('rotate(0deg)')
    wrapper.unmount()
  })

  it('gives the focus back and tells once it is open or closed', async () => {
    const afterOpenChange = vi.fn()
    const state = reactive({ open: false })
    const wrapper = mount(() => (
      <div>
        <button id="before">before</button>
        <Image src="/a.png" preview={{ ...inline, open: state.open, afterOpenChange } as any} />
      </div>
    ), { attachTo: document.body, global: { stubs: { transition: false } } })
    query('#before')!.focus()
    state.open = true
    await vi.waitFor(() => expect(afterOpenChange.mock.calls).toEqual([[true]]))
    state.open = false
    await vi.waitFor(() => expect(afterOpenChange.mock.calls).toEqual([[true], [false]]))
    expect(document.activeElement).toBe(query('#before'))
    expect(preview()).toBeNull()
    wrapper.unmount()
    expect(preview()).toBeNull()
  })

  it('opens with the motion that is set along with it', async () => {
    const state = reactive({ open: true, motionName: 'a' })
    const wrapper = mount(() => <Image src="/a.png" preview={{ ...inline, open: state.open, motionName: state.motionName } as any} />, { attachTo: document.body, global: { stubs: { transition: false } } })
    await vi.waitFor(() => expect(preview()!.className).not.toContain('enter'))
    state.open = false
    await vi.waitFor(() => expect(preview()).toBeNull())
    const names: string[] = []
    const observer = new MutationObserver(() => names.push(preview()?.className ?? ''))
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
    state.motionName = 'b'
    state.open = true
    await vi.waitFor(() => expect(names.join(' ')).toContain('-enter'))
    observer.disconnect()
    expect(names.join(' ')).toContain('b-enter')
    expect(names.join(' ')).not.toContain('a-enter')
    wrapper.unmount()
  })

  it('renders into the body and leaves nothing behind', async () => {
    const wrapper = mount(() => <main><Image src="/a.png" preview={{ open: true }} /></main>, { attachTo: document.body })
    await flush()
    expect(preview()).toBeTruthy()
    expect(query('main')!.contains(preview())).toBe(false)
    expect(document.body.contains(preview())).toBe(true)
    wrapper.unmount()
    await flush()
    expect(preview()).toBeNull()
  })
})

describe('group operations', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  function openGroup(config: Record<string, any> = {}, props: Record<string, any> = {}) {
    const onChange = vi.fn()
    const onOpenChange = vi.fn()
    const wrapper = mount(() => (
      <PreviewGroup preview={{ ...inline, onChange, onOpenChange, ...config } as any} {...props}>
        <Image src="/a.png" />
        <Image src="/b.png" alt="b" />
        <Image src="/skip.png" preview={false} />
        <Image src="/c.png" preview={{ src: '/c-large.png' }} />
      </PreviewGroup>
    ), { attachTo: document.body })
    const src = () => previewImg()?.getAttribute('src')
    const progress = () => preview('progress')?.textContent
    return { wrapper, onChange, onOpenChange, src, progress }
  }

  it('starts at the clicked image and goes on with buttons and arrow keys', async () => {
    const onEmit = vi.fn()
    const { wrapper, onChange, onOpenChange, src, progress } = openGroup({}, { onChange: onEmit })
    await flush()
    await wrapper.findAll('.vc-image')[1]!.trigger('click')
    await flush()
    expect([src(), progress()]).toEqual(['/b.png', '2 / 3'])
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true])

    await press('ArrowRight')
    expect([src(), progress()]).toEqual(['/c-large.png', '3 / 3'])
    // The last one
    await press('ArrowRight')
    query('.vc-image-preview-switch-next')!.click()
    await flush()
    expect(src()).toBe('/c-large.png')

    await press('ArrowLeft')
    query('.vc-image-preview-switch-prev')!.click()
    await flush()
    expect(src()).toBe('/a.png')
    await press('ArrowLeft')
    expect(onChange.mock.calls).toEqual([[2, 1], [1, 2], [0, 1]])
    expect(onEmit.mock.calls).toEqual([[2, 1], [1, 2], [0, 1]])

    await press('Escape')
    expect(onOpenChange.mock.calls.at(-1)).toEqual([false, { current: 0 }])
    await closed()
    await press('ArrowRight')
    expect(onChange).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('switches without a transition and resets the transform', async () => {
    const onTransform = vi.fn()
    const { wrapper } = openGroup({ onTransform })
    await flush()
    await wrapper.find('.vc-image').trigger('click')
    await flush()
    action('rotateLeft').click()
    await frame()
    const durations = new Set<string>()
    const observer = new MutationObserver(() => durations.add(previewImg().style.transitionDuration))
    observer.observe(previewImg(), { attributes: true })
    query('.vc-image-preview-switch-next')!.click()
    await nextTick()
    expect(onTransform.mock.calls.at(-1)![0].action).toBe('next')
    await flush()
    observer.disconnect()
    expect([...durations]).toContain('0s')
    expect(style()).toContain('rotate(0deg)')
    expect(previewImg().style.transitionDuration).toBe('')
    wrapper.unmount()
  })

  it('follows a controlled current', async () => {
    const state = reactive({ current: 1, open: true })
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <PreviewGroup items={['/a.png', '/b.png', '/c.png']} preview={{ ...inline, ...state, onChange } as any} />
    ), { attachTo: document.body })
    await flush()
    const src = () => previewImg()?.getAttribute('src')
    expect(src()).toBe('/b.png')
    query('.vc-image-preview-switch-next')!.click()
    await flush()
    expect(onChange).toHaveBeenCalledWith(2, 1)
    expect(src()).toBe('/b.png')
    state.current = 2
    await flush()
    expect(src()).toBe('/c.png')
    wrapper.unmount()
  })

  it('opens the item with the src of the image', async () => {
    const { wrapper, src, progress } = openGroup({}, { items: ['/x.png', { src: '/b.png', alt: 'from items', foo: 1 }] })
    await flush()
    await wrapper.findAll('.vc-image')[1]!.trigger('click')
    await flush()
    expect([src(), progress(), previewImg().alt]).toEqual(['/b.png', '2 / 2', 'from items'])
    await press('Escape')
    await closed()
    // Not one of them
    await wrapper.findAll('.vc-image')[0]!.trigger('click')
    await flush()
    expect(src()).toBe('/x.png')
    wrapper.unmount()
  })

  it('has no switches for a single image', async () => {
    const wrapper = mount(() => (
      <PreviewGroup preview={inline as any}><Image src="/a.png" /></PreviewGroup>
    ), { attachTo: document.body })
    await flush()
    await wrapper.find('.vc-image').trigger('click')
    await flush()
    expect(preview('progress')!.textContent).toBe('1 / 1')
    expect(query('.vc-image-preview-switch')).toBeNull()
    wrapper.unmount()
  })
})
