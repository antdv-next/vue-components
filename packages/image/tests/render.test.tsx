import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, ref, shallowRef } from 'vue'
import Image, { PreviewGroup } from '../src'
import { action, flush, frame, isVapor, press, preview, previewImg, query, strip } from './helper'

const inline = { getContainer: false as const }
const open = { ...inline, open: true }

function mountImage(config: Record<string, any>, slots: Record<string, any> = {}) {
  return mount(() => <Image src="/a.png" alt="desc" width={10} preview={{ ...open, ...config } as any} v-slots={slots} />, { attachTo: document.body })
}

const body = () => strip(preview('body')!.innerHTML)

describe('render functions', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // In Vapor a default node cannot be the child of a vnode, only next to one
  it.each([
    ['next to other nodes', (node: any) => [<hr />, node, <hr />]],
    ...(isVapor ? [] : [['in an element', (node: any) => <section>{node}</section>] as const]),
  ])('renders the image of imageRender %s', async (_, render) => {
    const imageRender = vi.fn(render as any)
    const wrapper = mountImage({ imageRender })
    await flush()
    const [, info] = imageRender.mock.calls[0] as any
    expect(info.image).toEqual({ url: '/a.png', alt: 'desc', width: 10, height: undefined })
    expect(info.transform).toMatchObject({ scale: 1, rotate: 0 })
    // Only a group has it
    expect('current' in info).toBe(false)
    expect(preview('body')!.firstElementChild!.tagName).toMatch(/SECTION|HR/)
    expect(previewImg()).toBeTruthy()

    // Works like the default one
    action('rotateRight').click()
    await frame()
    expect(previewImg().style.transform).toContain('rotate(90deg)')
    previewImg().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
    await frame()
    expect(previewImg().style.transform).toContain('scale3d(1.5, 1.5, 1)')
    wrapper.unmount()
  })

  it('replaces the image with imageRender', async () => {
    const label = ref('one')
    const wrapper = mountImage({
      imageRender: (_: any, { transform }: any) => <video data-rotate={transform.rotate}>{label.value}</video>,
    })
    await flush()
    expect(body()).toBe('<video data-rotate="0">one</video>')
    label.value = 'two'
    await flush()
    expect(body()).toBe('<video data-rotate="0">two</video>')
    action('rotateRight').click()
    await frame()
    expect(body()).toBe('<video data-rotate="90">two</video>')
    wrapper.unmount()
  })

  it.each([null, undefined, false])('renders nothing when imageRender returns %s', async (result) => {
    const wrapper = mountImage({ imageRender: () => result })
    await flush()
    expect(body()).toBe('')
    wrapper.unmount()
  })

  it.skipIf(isVapor)('gives vnodes of elements that can be cloned', async () => {
    const onClick = vi.fn()
    const seen: any = {}
    const wrapper = mountImage({
      imageRender: (node: any) => {
        seen.image = node.type
        return cloneVNode(node, { 'class': 'mine', 'data-a': '1', onClick })
      },
      actionsRender: (node: any, { icons }: any) => {
        seen.actions = [node.type, node.children.length]
        seen.icon = [icons.flipXIcon.type, icons.flipXIcon.key, icons.flipXIcon.props['aria-label']]
        return [cloneVNode(node, { class: 'bar' }), cloneVNode(icons.flipXIcon, { class: 'extra', onClick })]
      },
    })
    await flush()
    expect(seen).toEqual({ image: 'img', actions: ['div', 6], icon: ['button', 'flipX', 'flipX'] })
    expect(previewImg().className).toBe('vc-image-preview-img mine')
    previewImg().click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(preview('actions')!.className).toBe('vc-image-preview-actions bar')

    // Adds to the listener of the button
    query('.extra')!.click()
    await frame()
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(previewImg().style.transform).toContain('scale3d(-1, 1, 1)')
    wrapper.unmount()
  })

  it.each([
    ['next to other nodes', (node: any, { icons }: any) => [icons.zoomInIcon, <hr />, icons.rotateLeftIcon, node]],
    ...(isVapor
      ? []
      : [['in an element', (node: any, { icons }: any) => (
          <main>
            {icons.zoomInIcon}
            <hr />
            {icons.rotateLeftIcon}
            {node}
          </main>
        )] as const]),
  ])('renders the toolbar of actionsRender %s', async (_, actionsRender) => {
    const wrapper = mountImage({ actionsRender, icons: { zoomIn: <i>+</i> } })
    await flush()
    const bar = () => [...(query('main') ?? preview('footer'))!.children] as HTMLElement[]
    expect(bar().map(el => el.tagName)).toEqual(['BUTTON', 'HR', 'BUTTON', 'DIV'])
    expect(strip(bar()[0]!.innerHTML)).toBe('<i>+</i>')
    expect(preview('actions')!.querySelectorAll('button')).toHaveLength(6)

    bar()[0]!.click()
    await frame()
    expect(previewImg().style.transform).toContain('scale3d(1.5, 1.5, 1)')
    bar()[2]!.click()
    await frame()
    expect(previewImg().style.transform).toContain('rotate(-90deg)')
    wrapper.unmount()
  })

  it('gives actions and the state to actionsRender', async () => {
    let info: any
    const onOpenChange = vi.fn()
    const wrapper = mountImage({
      onOpenChange,
      actionsRender: (_: any, given: any) => {
        info = given
        return <b>{given.transform.rotate}</b>
      },
    })
    await flush()
    const footer = () => preview('footer')!.textContent
    expect(footer()).toBe('0')
    expect([info.current, info.total, info.icons.prevIcon, info.icons.nextIcon]).toEqual([0, 1, undefined, undefined])
    expect(info.image.url).toBe('/a.png')
    const { actions } = info
    actions.onRotateRight()
    await frame()
    expect(footer()).toBe('90')
    actions.onReset()
    await frame()
    expect(footer()).toBe('0')
    actions.onFlipX()
    await frame()
    actions.onZoomIn()
    await frame()
    expect(previewImg().style.transform).toContain('scale3d(-1.5, 1.5, 1)')
    actions.onClose()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    wrapper.unmount()
  })

  it('keeps a component of the toolbar while the image changes', async () => {
    const onSetup = vi.fn()
    const Tool = defineComponent({
      props: ['label'],
      setup(props) {
        onSetup()
        return () => <em>{props.label}</em>
      },
    })
    const wrapper = mountImage({ actionsRender: () => <Tool label="tool" /> })
    await flush()
    previewImg().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }))
    await frame()
    expect(previewImg().style.transform).toContain('1.5')
    expect(preview('footer')!.textContent).toBe('tool')
    expect(onSetup).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it.skipIf(isVapor)('lets JSX components be cloned while it updates', async () => {
    const Tool = defineComponent({ props: ['label'], setup: props => () => <em>{props.label}</em> })
    const clone = (label: any) => cloneVNode(<Tool label="none" />, { label })
    const wrapper = mountImage({
      imageRender: (_: any, { transform }: any) => clone(`i${transform.scale}`),
      actionsRender: (_: any, { transform, actions }: any) => (
        <button id="go" onClick={actions.onZoomIn}>{clone(`a${transform.scale}`)}</button>
      ),
      closeIcon: clone('x'),
    })
    await flush()
    query('#go')!.click()
    // There is no image to zoom, so turn it instead
    await frame()
    expect(body()).toBe('<em>i1</em>')
    expect(preview('footer')!.textContent).toBe('a1')
    wrapper.unmount()
  })

  // The slots of a Virtual DOM parent render vnodes only, so they cannot use a default node of
  // Vapor. `tests/vapor` has the slots of a Vapor parent.
  const slotNode = (node: any, part: string) => isVapor ? <i class={`vc-image-preview-${part}`} /> : node

  it('takes the render functions of an image from slots', async () => {
    const wrapper = mountImage({}, {
      imageRender: (node: any, info: any) => [<section title={info.image.url} />, slotNode(node, 'img')],
      actionsRender: ({ actionsNode, actions, transform }: any) => [
        <div class="bar" onClick={actions.onRotateRight}>{transform.rotate}</div>,
        slotNode(actionsNode, 'actions'),
      ],
    })
    await flush()
    expect(preview('body')!.querySelector('[title="/a.png"] + .vc-image-preview-img')).toBeTruthy()
    expect(query('.bar + .vc-image-preview-actions')).toBeTruthy()
    query('.bar')!.click()
    await frame()
    expect(query('.bar')!.textContent).toBe('90')
    wrapper.unmount()
  })

  it('prefers the config of an image over its slots', async () => {
    const wrapper = mountImage(
      { imageRender: () => 'config image', actionsRender: () => 'config actions' },
      { imageRender: () => 'slot image', actionsRender: () => 'slot actions' },
    )
    await flush()
    expect(body()).toBe('config image')
    expect(preview('footer')!.textContent).toBe('config actions')
    wrapper.unmount()
  })

  it('updates what slots render from outside', async () => {
    const label = shallowRef('one')
    const wrapper = mount(() => {
      const text = label.value
      return (
        <Image src="/a.png" preview={open as any}>
          {{ imageRender: () => <i>{text}</i>, actionsRender: () => <b>{text}</b>, cover: () => text }}
        </Image>
      )
    }, { attachTo: document.body })
    await flush()
    const texts = () => [body(), preview('footer')!.textContent, query('.vc-image-cover')!.textContent]
    expect(texts()).toEqual(['<i>one</i>', 'one', 'one'])
    label.value = 'two'
    await flush()
    expect(texts()).toEqual(['<i>two</i>', 'two', 'two'])
    wrapper.unmount()
  })

  describe('of a group', () => {
    const items = ['/a.png', '/b.png']
    const mountGroup = (config: Record<string, any> = {}, slots: Record<string, any> = {}) =>
      mount(() => <PreviewGroup items={items} preview={{ ...open, ...config } as any} v-slots={slots} />, { attachTo: document.body })
    const footer = () => preview('footer')!.textContent

    it('renders the count', async () => {
      const wrapper = mountGroup({ countRender: (current: number, total: number) => <i>{`${current}-${total}`}</i>, actionsRender: () => null })
      await flush()
      expect(strip(preview('footer')!.innerHTML)).toBe('<div class="vc-image-preview-progress"><i>1-2</i></div>')
      await press('ArrowRight')
      expect(footer()).toBe('2-2')
      wrapper.unmount()
    })

    it('gives the current image to every function', async () => {
      const wrapper = mountGroup({
        imageRender: (_: any, { image, current }: any) => <i>{`${current} ${image.url}`}</i>,
        actionsRender: (_: any, { icons, current, total, image, actions }: any) => [
          icons.prevIcon,
          icons.nextIcon,
          <p onClick={() => actions.onActive(1)}>{`${current} ${total} ${image.url}`}</p>,
        ],
      })
      await flush()
      expect(body()).toBe('<i>0 /a.png</i>')
      expect(query('p')!.textContent).toBe('0 2 /a.png')
      expect(action('prev').disabled).toBe(true)
      action('next').click()
      await flush()
      expect(body()).toBe('<i>1 /b.png</i>')
      expect(query('p')!.textContent).toBe('1 2 /b.png')
      expect([action('prev').disabled, action('next').disabled]).toEqual([false, true])
      action('prev').click()
      await flush()
      query('p')!.click()
      await flush()
      expect(body()).toBe('<i>1 /b.png</i>')
      wrapper.unmount()
    })

    it('takes them from slots', async () => {
      const wrapper = mountGroup({ countRender: () => 'config count' }, {
        countRender: (current: number, total: number) => `count ${current} of ${total}`,
        actionsRender: (node: any, { total }: any) => [<main>{total}</main>, slotNode(node, 'actions')],
      })
      await flush()
      expect(preview('progress')!.textContent).toBe('count 1 of 2')
      expect(query('main + .vc-image-preview-actions')).toBeTruthy()
      expect(query('main')!.textContent).toBe('2')
      await press('ArrowRight')
      expect(preview('progress')!.textContent).toBe('count 2 of 2')
      wrapper.unmount()
    })

    it('prefers actionsRender of the config over the slot', async () => {
      const wrapper = mountGroup({ actionsRender: () => 'config', countRender: () => '' }, { actionsRender: () => 'slot' })
      await flush()
      expect(footer()).toBe('config')
      wrapper.unmount()
    })
  })
})
