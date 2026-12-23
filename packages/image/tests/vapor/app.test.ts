import { describe, expect, it, vi } from 'vitest'
import { createTextNode, nextTick, template } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Image, { PreviewGroup } from '../../src'
import { action, closed, flush, frame, mouse, press, preview, previewImg, query, touch } from '../helper'
import Host from './Host.vue'

vi.mock('../../src/util', async importOriginal => ({
  ...await importOriginal<object>(),
  isImageValid: (src: string) => src === '/bad.png' ? Promise.resolve(false) : new Promise(() => {}),
}))

async function open(target = query('.vc-image')!) {
  // A group collects its images once they are mounted
  await flush()
  target.click()
  await flush()
}

const isLocked = () => document.head.innerHTML.includes('overflow-y: hidden')

describe('image in a plain Vapor app', () => {
  it('updates in place', async () => {
    const { host, state } = mountVapor(Image, { 'src': '/a.png', 'width': 100, 'data-id': '1', 'class': 'x' })
    const root = host.firstElementChild as HTMLElement
    const img = host.querySelector('img')!
    expect(root.style.width).toBe('100px')
    expect(root.tabIndex).toBe(0)
    expect(img.className).toBe('vc-image-img x')

    Object.assign(state, { 'src': '/b.png', 'width': '50%', 'data-id': '2', 'class': 'y', 'alt': 'alt', 'rootClassName': 'r', 'preview': { cover: 'look' } })
    await flush()
    expect(host.firstElementChild).toBe(root)
    expect(host.querySelector('img')).toBe(img)
    expect(img.getAttribute('src')).toBe('/b.png')
    expect(img.className).toBe('vc-image-img y')
    expect(img.alt).toBe('alt')
    expect(root.dataset.id).toBe('2')
    expect(root.className).toBe('vc-image r')
    expect(root.style.width).toBe('50%')
    expect(root.getAttribute('aria-label')).toBe('alt')
    expect(host.querySelector('.vc-image-cover')!.textContent).toBe('look')

    state.preview = false
    await flush()
    expect(root.getAttribute('role')).toBeNull()
    expect(host.querySelector('.vc-image-cover')).toBeNull()
  })

  it('shows the fallback and the placeholder', async () => {
    const onError = vi.fn()
    const { host, state } = mountVapor(Image, { src: '/bad.png', fallback: '/f.png', placeholder: () => createTextNode('wait'), onError })
    expect(host.querySelector('.vc-image-placeholder')!.textContent).toBe('wait')
    // Fires the error event itself, as jsdom does not load images
    await flush()
    expect(onError).toHaveBeenCalledTimes(1)
    expect(host.querySelector('img')!.getAttribute('src')).toBe('/f.png')
    expect(host.firstElementChild!.className).toContain('vc-image-error')
    expect(host.querySelector('.vc-image-placeholder')).toBeNull()
    state.src = '/b.png'
    await flush()
    expect(host.querySelector('img')!.getAttribute('src')).toBe('/b.png')
  })

  it('opens, transforms and closes', async () => {
    const onOpenChange = vi.fn()
    const onTransform = vi.fn()
    const afterOpenChange = vi.fn()
    const { host } = mountVapor(Image, { src: '/a.png', preview: { onOpenChange, onTransform, afterOpenChange } })
    const root = host.firstElementChild as HTMLElement
    root.focus()
    await press('Enter', root)
    expect(onOpenChange.mock.calls).toEqual([[true]])
    await vi.waitFor(() => expect(afterOpenChange.mock.calls).toEqual([[true]]))
    expect(isLocked()).toBe(true)

    const img = previewImg()
    action('zoomIn').click()
    await frame()
    action('rotateRight').click()
    await frame()
    action('flipX').click()
    await frame()
    expect(img.style.transform).toContain('scale3d(-1.5, 1.5, 1) rotate(90deg)')
    expect(onTransform.mock.calls.map(([info]) => info.action)).toEqual(['zoomIn', 'rotateRight', 'flipX'])
    // The elements stay, a click does not lose the focus
    expect(previewImg()).toBe(img)

    await press('Escape')
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    await closed()
    expect(afterOpenChange).toHaveBeenLastCalledWith(false)
    expect(document.activeElement).toBe(root)
    expect(isLocked()).toBe(false)
  })

  it('zooms with the wheel, drags and pinches', async () => {
    mountVapor(Image, { src: '/a.png' })
    await open()
    const img = previewImg()
    img.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
    await frame()
    expect(img.style.transform).toContain('scale3d(1.5, 1.5, 1)')

    await mouse(img, 'mousedown', 0, 0, { button: 0 })
    await mouse(window, 'mousemove', 30, 40)
    expect(preview()!.classList.contains('vc-image-preview-moving')).toBe(true)
    expect(img.style.transform).toContain('translate3d(')
    expect(img.style.transform).not.toContain('translate3d(0px, 0px, 0)')
    await mouse(window, 'mouseup', 30, 40)
    expect(preview()!.classList.contains('vc-image-preview-moving')).toBe(false)

    const before = img.style.transform
    await touch(img, 'touchstart', [0, 0], [10, 0])
    expect(img.style.transitionDuration).toBe('0s')
    await touch(img, 'touchmove', [0, 0], [20, 0])
    expect(img.style.transform).not.toBe(before)
    await touch(img, 'touchend')
    expect(img.style.transitionDuration).toBe('')
  })

  it('follows a controlled preview', async () => {
    const onOpenChange = vi.fn()
    const { state } = mountVapor(Image, { src: '/a.png', preview: { open: true, onOpenChange } })
    await flush()
    query('.vc-image-preview-mask')!.click()
    await flush()
    expect(onOpenChange.mock.calls).toEqual([[false]])
    expect(preview()).toBeTruthy()
    state.preview = { open: true, icons: { close: 'X' }, zIndex: 9 }
    await flush()
    expect(query('.vc-image-preview-close')!.textContent).toBe('X')
    expect(preview()!.style.zIndex).toBe('9')
    state.preview = { open: false }
    await closed()
  })

  it('walks through a group', async () => {
    const onChange = vi.fn()
    const { state } = mountVapor(PreviewGroup, { items: ['/a.png', { src: '/b.png', alt: 'b' }], preview: { open: true }, onChange })
    await flush()
    const img = previewImg()
    expect(preview('progress')!.textContent).toBe('1 / 2')
    expect(query('.vc-image-preview-switch-prev')!.className).toContain('vc-image-preview-switch-disabled')
    await press('ArrowRight')
    expect(onChange.mock.calls).toEqual([[1, 0]])
    expect(previewImg()).toBe(img)
    expect(img.alt).toBe('b')
    query('.vc-image-preview-switch-prev')!.click()
    await flush()
    expect(img.getAttribute('src')).toBe('/a.png')
    state.items = ['/a.png', '/c.png', '/d.png']
    await flush()
    expect(preview('progress')!.textContent).toBe('1 / 3')
  })

  it('registers the images of a group', async () => {
    const { host, instance } = mountVapor(Host, { group: true })
    await open(host.querySelectorAll<HTMLElement>('.vc-image')[1])
    expect(previewImg().getAttribute('src')).toBe('/b.png')
    instance.list = ['/0.png', '/a.png', '/b.png']
    await flush()
    expect(preview('progress')!.textContent).toContain('/ 3')
    expect(host.querySelectorAll('.vc-image')).toHaveLength(3)
  })

  it('takes DOM nodes from render functions', async () => {
    const element = (html: string) => template(html)() as HTMLElement
    const { state } = mountVapor(PreviewGroup, {
      items: ['/a.png', '/b.png'],
      preview: {
        open: true,
        countRender: (current: number, total: number) => `${current} of ${total}`,
        imageRender: (node: any) => [element('<hr>'), node],
        actionsRender: (_: any, { icons, current, actions }: any) => {
          const button = element('<b></b>')
          button.textContent = `at ${current}`
          button.addEventListener('click', () => actions.onActive(1))
          return [icons.zoomInIcon, button]
        },
      },
    })
    await flush()
    const img = previewImg()
    expect(img.previousElementSibling!.tagName).toBe('HR')
    expect(preview('progress')!.textContent).toBe('1 of 2')
    expect(query('.vc-image-preview-footer b')!.textContent).toBe('at 0')
    action('zoomIn').click()
    await frame()
    expect(img.style.transform).toContain('scale3d(1.5')

    query('.vc-image-preview-footer b')!.click()
    await flush()
    expect(preview('progress')!.textContent).toBe('2 of 2')
    expect(query('.vc-image-preview-footer b')!.textContent).toBe('at 1')
    // It has read nothing that changed
    expect(previewImg()).toBe(img)

    state.preview = { open: true, imageRender: () => element('<video></video>') }
    await flush()
    expect(previewImg()).toBeNull()
    expect(preview('body')!.innerHTML).toContain('<video>')
    state.preview = { open: true }
    await flush()
    await frame()
    // The new element zooms as well
    previewImg().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
    await frame()
    expect(previewImg().style.transform).not.toContain('scale3d(1, 1, 1)')
  })

  it('renders the default nodes in the slots of a template', async () => {
    const { host, instance, state } = mountVapor(Host, { custom: true })
    expect(host.querySelector('.vc-image-cover')!.textContent).toBe('one')
    expect(host.querySelector('.vc-image-placeholder')!.textContent).toBe('loading')
    await open()
    const img = previewImg()
    expect(img.parentElement!.tagName).toBe('FIGURE')
    expect(query('nav .vc-image-preview-actions')!.children).toHaveLength(6)
    query('.turn')!.click()
    await frame()
    expect(img.style.transform).toContain('rotate(90deg)')
    expect(query('.turn')!.textContent).toBe('90')
    action('rotateRight').click()
    await frame()
    expect(query('.turn')!.textContent).toBe('180')
    instance.label = 'two'
    await flush()
    expect(img.parentElement!.title).toBe('two 180')
    expect(previewImg()).toBe(img)
    expect(host.querySelector('.vc-image-cover')!.textContent).toBe('two')

    state.custom = false
    await flush()
    expect(query('nav')).toBeNull()
    expect(preview('footer')!.querySelectorAll('button')).toHaveLength(6)
    action('rotateRight').click()
    await frame()
    expect(previewImg().style.transform).toContain('rotate(270deg)')
  })

  it('renders the slots of a group', async () => {
    const { instance } = mountVapor(Host, { group: true, custom: true })
    await open()
    expect(previewImg().parentElement!.title).toBe('one 0')
    expect(preview('progress')!.innerHTML).toContain('<b>one 1 of 2</b>')
    expect(query('.jump')!.textContent).toBe('0 2 /a.png')
    query('nav .vc-image-preview-actions-action-next')!.click()
    await flush()
    expect(query('.jump')!.textContent).toBe('1 2 /b.png')
    expect(previewImg().parentElement!.title).toBe('one 1')
    instance.label = 'two'
    await nextTick()
    expect(preview('progress')!.innerHTML).toContain('<b>two 2 of 2</b>')
  })

  it('leaves nothing behind when it unmounts while it is open', async () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const { state } = mountVapor(Host, {})
    await open()
    expect(preview()).toBeTruthy()
    state.group = true
    await flush()
    expect(preview()).toBeNull()
    expect(isLocked()).toBe(false)
    const names = (spy: typeof add) => spy.mock.calls.map(([name]) => name).filter(name => name === 'keydown').length
    expect(names(remove as any)).toBeGreaterThanOrEqual(names(add))
    add.mockRestore()
    remove.mockRestore()
  })
})
