import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Image, { PreviewGroup } from '../src'
import { flush, order, preview, previewImg, query, strip } from './helper'

const inline = { getContainer: false as const }

const icons = {
  flipX: 'fx',
  flipY: 'fy',
  rotateLeft: 'rl',
  rotateRight: 'rr',
  zoomIn: 'zi',
  zoomOut: 'zo',
  close: 'x',
  left: 'l',
  right: 'r',
}

const actionsHtml = [
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-flipY" aria-label="flipY">fy</button>',
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-flipX" aria-label="flipX">fx</button>',
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-rotateLeft" aria-label="rotateLeft">rl</button>',
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-rotateRight" aria-label="rotateRight">rr</button>',
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-zoomOut vc-image-preview-actions-action-disabled" disabled="" aria-label="zoomOut">zo</button>',
  '<button type="button" class="vc-image-preview-actions-action vc-image-preview-actions-action-zoomIn" aria-label="zoomIn">zi</button>',
].join('')

describe('image structure', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('keeps names and statics', () => {
    expect((Image as any).PreviewGroup).toBe(PreviewGroup)
  })

  it('renders the root and the image', async () => {
    const wrapper = mount(() => (
      <Image
        src="/a.png"
        alt="desc"
        id="id"
        data-a="1"
        class="custom"
        style={{ color: 'red' }}
        width={200}
        height="100"
        rootClassName="root-cls"
        {...{ crossOrigin: 'anonymous', decoding: 'async', loading: 'lazy', srcset: '/a2.png 2x', unknown: 'x' }}
      />
    ))
    expect(order(wrapper.html({ raw: true } as any))).toBe(order(
      '<div id="id" data-a="1" class="vc-image root-cls" role="button" tabindex="0" aria-label="desc" style="width: 200px; height: 100px;">'
      + '<img crossorigin="anonymous" decoding="async" loading="lazy" srcset="/a2.png 2x" alt="desc" src="/a.png" class="vc-image-img custom" style="height: 100px; color: red;" width="200" height="100">'
      + '<div class="vc-image-cover vc-image-cover-center"></div>'
      + '</div>',
    ))
    wrapper.unmount()
  })

  it('leaves the role and the tab index to the parent without a preview', () => {
    const wrapper = mount(() => (
      <Image src="/a.png" alt="desc" preview={false} role="img" aria-label="label" {...{ tabIndex: 3 }} />
    ))
    const root = wrapper.find('.vc-image')
    expect(root.attributes()).toMatchObject({ 'role': 'img', 'tabindex': '3', 'aria-label': 'label' })
    expect(wrapper.find('.vc-image-cover').exists()).toBe(false)
  })

  it('prefers the given label and tab index', () => {
    const wrapper = mount(() => <Image src="/a.png" alt="desc" aria-label="label" {...{ tabIndex: -1 }} />)
    expect(wrapper.find('.vc-image').attributes()).toMatchObject({ 'role': 'button', 'tabindex': '-1', 'aria-label': 'label' })
  })

  it('applies semantic classes and styles', async () => {
    const wrapper = mount(() => (
      <Image
        src="/a.png"
        prefixCls="i"
        rootClassName="shared"
        classNames={{ root: 'c-root', image: 'c-image', cover: 'c-cover', popup: { root: 'p-root', mask: 'p-mask', body: 'p-body', footer: 'p-footer', actions: 'p-actions', close: 'p-close' } }}
        styles={{ root: { top: '1px' }, image: { top: '2px' }, cover: { top: '3px' }, popup: { root: { top: '4px' }, mask: { top: '5px' }, body: { top: '6px' }, footer: { top: '7px' }, actions: { top: '8px' }, close: { top: '9px' } } }}
        preview={{ ...inline, open: true, zIndex: 5, rootClassName: 'cfg', cover: { coverNode: 'C', placement: 'top' } } as any}
      />
    ), { attachTo: document.body })
    await flush()
    const top = (selector: string) => {
      const el = query(selector)!
      return [el.className, el.style.top]
    }
    expect(top('.i')).toEqual(['i shared c-root', '1px'])
    expect(top('.i-img')).toEqual(['i-img c-image', '2px'])
    expect(top('.i-cover')).toEqual(['i-cover c-cover i-cover-top', '3px'])
    expect(query('.i-cover')!.textContent).toBe('C')
    const root = query('.i-preview')!
    expect(strip(root.className).split(' ').filter(cls => !cls.includes('fade'))).toEqual(['i-preview', 'cfg', 'shared', 'p-root', 'i-preview-movable'])
    expect([root.style.top, root.style.zIndex]).toEqual(['4px', '5'])
    expect(top('.p-mask')).toEqual(['i-preview-mask p-mask', '5px'])
    expect(top('.p-body')).toEqual(['i-preview-body p-body', '6px'])
    expect(top('.p-footer')).toEqual(['i-preview-footer p-footer', '7px'])
    expect(top('.p-actions')).toEqual(['i-preview-actions p-actions', '8px'])
    expect(top('.p-close')).toEqual(['i-preview-close p-close', '9px'])
    wrapper.unmount()
  })

  it('follows attributes that are added, changed and removed', async () => {
    const attrs = ref<Record<string, any>>({})
    const wrapper = mount(() => <Image src="/a.png" preview={false} {...attrs.value} />)
    const root = wrapper.find('.vc-image')
    const img = wrapper.find('img')

    attrs.value = { 'data-a': '1', 'alt': 'x', 'class': 'c', 'style': { color: 'red' }, 'loading': 'lazy' }
    await nextTick()
    expect(root.attributes('data-a')).toBe('1')
    expect(img.attributes()).toMatchObject({ alt: 'x', class: 'vc-image-img c', style: 'color: red;' })

    attrs.value = { 'data-b': '2' }
    await nextTick()
    expect(root.attributes('data-a')).toBeUndefined()
    expect(root.attributes('data-b')).toBe('2')
    expect(img.attributes('alt')).toBeUndefined()
    expect(img.attributes('class')).toBe('vc-image-img')
    expect(img.attributes('style') || '').toBe('')
  })

  it('renders the preview', async () => {
    const wrapper = mount(() => (
      <Image src="/a.png" alt="desc" width={20} preview={{ ...inline, open: true, icons, motionName: '' } as any} />
    ), { attachTo: document.body, global: { stubs: { transition: false } } })
    await flush()
    const root = preview()!
    root.className = root.className.split(' ').filter(cls => !cls.startsWith('v-')).join(' ')
    expect(order(root.outerHTML)).toBe(order(
      '<div class="vc-image-preview vc-image-preview-movable" role="dialog" aria-modal="true" aria-label="desc" tabindex="-1">'
      + '<div class="vc-image-preview-mask"></div>'
      + '<div class="vc-image-preview-body">'
      + '<img alt="desc" src="/a.png" class="vc-image-preview-img" style="transform: translate3d(0px, 0px, 0) scale3d(1, 1, 1) rotate(0deg);">'
      + '</div>'
      + '<button class="vc-image-preview-close" type="button">x</button>'
      + `<div class="vc-image-preview-footer"><div class="vc-image-preview-actions">${actionsHtml}</div></div>`
      + '</div>',
    ))
    wrapper.unmount()
  })

  it('renders the preview of a group', async () => {
    const wrapper = mount(() => (
      <PreviewGroup items={['/a.png', { src: '/b.png', alt: 'b' } as any]} icons={icons} preview={{ ...inline, open: true, current: 1 } as any} />
    ), { attachTo: document.body })
    await flush()
    const html = order(preview()!.innerHTML)
    expect(previewImg().getAttribute('src')).toBe('/b.png')
    expect(previewImg().alt).toBe('b')
    expect(html).toContain(order(
      '<button type="button" class="vc-image-preview-switch vc-image-preview-switch-prev">l</button>'
      + '<button type="button" class="vc-image-preview-switch vc-image-preview-switch-next vc-image-preview-switch-disabled">r</button>'
      + '<div class="vc-image-preview-footer"><div class="vc-image-preview-progress"><bdi>2 / 2</bdi></div>'
      + `<div class="vc-image-preview-actions">${actionsHtml}</div></div>`,
    ))
    wrapper.unmount()
  })

  it.each([
    [undefined, 'x'],
    [true, 'x'],
    ['own', 'own'],
    [false, undefined],
    [null, undefined],
  ])('renders the close button for closeIcon=%s', async (closeIcon, text) => {
    const wrapper = mount(() => (
      <Image src="/a.png" preview={{ ...inline, open: true, icons, closeIcon } as any} />
    ), { attachTo: document.body })
    await flush()
    expect(preview('close')?.textContent).toBe(text)
    wrapper.unmount()
  })

  it('renders vnodes as icons in every place', async () => {
    const nodes = { left: <i>l</i>, right: <i>r</i>, flipX: <b>fx</b>, close: <u>x</u> }
    const wrapper = mount(() => (
      <div>
        {[0, 1].map(key => (
          <PreviewGroup key={key} items={['/a.png', '/b.png']} preview={{ ...inline, open: true, icons: nodes } as any} />
        ))}
      </div>
    ), { attachTo: document.body })
    await flush()
    const texts = (selector: string) => [...document.body.querySelectorAll(selector)].map(el => strip(el.innerHTML))
    expect(texts('.vc-image-preview-switch-prev')).toEqual(['<i>l</i>', '<i>l</i>'])
    expect(texts('.vc-image-preview-actions-action-flipX')).toEqual(['<b>fx</b>', '<b>fx</b>'])
    expect(texts('.vc-image-preview-close')).toEqual(['<u>x</u>', '<u>x</u>'])
    wrapper.unmount()
  })

  it('renders the cover as a node, an object or a slot', async () => {
    const cover = ref<any>(<i>node</i>)
    const wrapper = mount(() => <Image src="/a.png" preview={{ cover: cover.value } as any} />)
    const html = () => {
      const el = wrapper.find('.vc-image-cover')
      return el.exists() ? [el.classes().at(-1), strip(el.element.innerHTML)] : undefined
    }
    expect(html()).toEqual(['vc-image-cover-center', '<i>node</i>'])
    cover.value = { coverNode: <b>obj</b>, placement: 'bottom' }
    await nextTick()
    expect(html()).toEqual(['vc-image-cover-bottom', '<b>obj</b>'])
    cover.value = 'text'
    await nextTick()
    expect(html()).toEqual(['vc-image-cover-center', 'text'])
    cover.value = false
    await nextTick()
    expect(html()).toBeUndefined()

    const slotted = mount(() => <Image src="/a.png" preview={{ cover: 'text' }} v-slots={{ cover: () => <i>slot</i> }} />)
    expect(strip(slotted.find('.vc-image-cover').element.innerHTML)).toBe('<i>slot</i>')
  })

  it('calls the handlers of the root', async () => {
    const onClick = vi.fn()
    const onKeydown = vi.fn()
    const wrapper = mount(() => <Image src="/a.png" preview={false} onClick={onClick} onKeydown={onKeydown} />)
    await wrapper.find('.vc-image').trigger('click')
    await wrapper.find('.vc-image').trigger('keydown', { key: 'a' })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onKeydown).toHaveBeenCalledTimes(1)
  })
})
