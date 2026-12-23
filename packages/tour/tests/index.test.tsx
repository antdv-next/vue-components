import type { TourProps } from '../src'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, onMounted, ref, shallowReactive, shallowRef } from 'vue'
import Tour from '../src'
import { cleanup, createTarget, find, fire, getPopup, mountTour, pressKey, settle, shownText, text } from './utils'

const isVapor = !!(Tour as any).__vapor
const steps = [{ title: 'one', description: 'first' }, { title: 'two', description: 'second' }, { title: 'three' }]

const title = () => getPopup() && text('.vc-tour-title')
const placeholder = () => find('.vc-tour-target-placeholder')
const box = ({ style }: HTMLElement) => [style.left, style.top, style.width, style.height]
function hole() {
  const rect = find('mask rect:nth-of-type(2)')
  return rect && ['x', 'y', 'width', 'height', 'rx'].map(name => rect.getAttribute(name))
}

function mountWith(state: TourProps & Record<string, any>) {
  const props = shallowReactive(state)
  mountTour(() => <Tour {...props} />)
  return props
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('tour', () => {
  it('goes through the steps', async () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    const onFinish = vi.fn()
    mountTour(() => <Tour steps={steps} onChange={onChange} onClose={onClose} onFinish={onFinish} />)
    await settle()
    expect(title()).toBe('one')
    expect(text('.vc-tour-description')).toBe('first')
    expect(find('.vc-tour-prev-btn')).toBeNull()

    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(title()).toBe('two')
    expect(Array.from(document.querySelectorAll('.vc-tour-sliders span'), el => el.className)).toEqual(['', 'active', ''])
    fire(find('.vc-tour-prev-btn'), 'click')
    await settle()
    expect(title()).toBe('one')
    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(title()).toBe('three')
    expect(text('.vc-tour-description')).toBe('')
    expect(find('.vc-tour-next-btn')).toBeNull()
    expect(onChange.mock.calls).toEqual([[1], [0], [1], [2]])

    fire(find('.vc-tour-finish-btn'), 'click')
    await settle()
    expect(getPopup()).toBeNull()
    expect(find('.vc-tour-mask')).toBeNull()
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onClose.mock.calls).toEqual([[2]])
  })

  it('keeps the focus of the buttons from step to step', async () => {
    mountWith({ steps })
    await settle()
    const button = find('.vc-tour-next-btn')
    button.focus()
    fire(button, 'click')
    await settle()
    expect(document.activeElement).toBe(find('.vc-tour-next-btn'))
    fire(button, 'click')
    await settle()
    expect(document.activeElement).toBe(find('.vc-tour-finish-btn'))
    find('.vc-tour-prev-btn').focus()
    pressKey('ArrowLeft')
    await settle()
    expect(document.activeElement).toBe(find('.vc-tour-prev-btn'))
  })

  it('renders the default panel', async () => {
    const state = mountWith({ steps })
    await settle()
    expect(find('.vc-tour-panel').outerHTML.replace(/<!--.*?-->/g, '')).toBe([
      '<div class="vc-tour-panel"><div class="vc-tour-section">',
      '<button type="button" aria-label="Close" class="vc-tour-close"><span class="vc-tour-close-x">×</span></button>',
      '<div class="vc-tour-header"><div class="vc-tour-title">one</div></div>',
      '<div class="vc-tour-description">first</div>',
      '<div class="vc-tour-footer"><div class="vc-tour-sliders"><span class="active"></span><span class=""></span><span class=""></span></div>',
      '<div class="vc-tour-actions"><button class="vc-tour-next-btn">Next</button></div></div>',
      '</div></div>',
    ].join(''))

    state.steps = [{ title: <b>node</b>, description: 0 }]
    await settle()
    expect(find('.vc-tour-title').innerHTML.replace(/<!--.*?-->/g, '')).toBe('<b>node</b>')
    expect(text('.vc-tour-description')).toBe('0')
    expect(find('.vc-tour-sliders').children).toHaveLength(0)
    expect(find('.vc-tour-actions').children).toHaveLength(1)
    expect(text('.vc-tour-finish-btn')).toBe('Finish')
  })

  it('applies the class names and styles', async () => {
    const names = ['section', 'footer', 'actions', 'header', 'title', 'description', 'mask', 'close'] as const
    const map = (get: (name: string) => any) => Object.fromEntries(names.map(name => [name, get(name)]))
    const state = mountWith({ 'steps': [{ title: 'one', className: 'step', style: { color: 'red' } }], 'classNames': map(name => `c-${name}`), 'styles': map(name => ({ order: name.length })), 'rootClassName': 'root', 'className': 'own', 'style': { opacity: 0.5 }, 'class': 'attr', 'zIndex': 5, 'data-a': 'a' })
    await settle()
    const semantic = () => names.map(name => [find(`.c-${name}`)?.className, find(`.c-${name}`)?.style.order])
    expect(semantic()).toEqual(names.map(name => [name === 'mask' ? 'vc-tour-mask root c-mask' : `vc-tour-${name} c-${name}`, String(name.length)]))
    expect(getPopup().className).toMatch(/^vc-tour root step( |$)/)
    expect(getPopup().style.color).toBe('red')
    expect(getPopup().style.zIndex).toBe('5')
    expect(find('.vc-tour-mask').style.zIndex).toBe('5')
    expect(placeholder().className).toBe('own attr root vc-tour-target-placeholder')
    expect(placeholder().style.opacity).toBe('0.5')
    expect(placeholder().hasAttribute('data-a')).toBe(false)

    state.classNames = { title: 'new' }
    state.styles = undefined
    state.style = undefined
    state.class = undefined
    state.prefixCls = 'my'
    await settle()
    expect(find('.my-title').className).toBe('my-title new')
    expect(find('.my-title').style.order).toBe('')
    expect(find('.my-section').className).toBe('my-section')
    expect(find('.my-target-placeholder').className).toBe('own root my-target-placeholder')
    expect(find('.my-target-placeholder').style.opacity).toBe('')
  })

  it('can be controlled', async () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    const state = mountWith({ steps, open: false, current: 1, onChange, onClose })
    await settle()
    expect(getPopup()).toBeNull()
    state.open = true
    await settle()
    expect(title()).toBe('two')
    fire(find('.vc-tour-next-btn'), 'click')
    fire(find('.vc-tour-close'), 'click')
    await settle()
    expect(title()).toBe('two')
    expect(onChange.mock.calls).toEqual([[2]])
    expect(onClose.mock.calls).toEqual([[1]])

    state.current = 2
    await settle()
    expect(title()).toBe('three')
    state.current = 3
    await settle()
    expect(getPopup()).toBeNull()
    state.current = 0
    await settle()
    expect(title()).toBe('one')
    state.open = false
    await settle()
    expect(getPopup()).toBeNull()
  })

  it('starts where it is told to, and from the first step the next time', async () => {
    const state = mountWith({ steps, defaultCurrent: 2, defaultOpen: false })
    await settle()
    expect(getPopup()).toBeNull()
    state.open = true
    await settle()
    expect(title()).toBe('one')
    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    state.open = false
    await settle()
    state.open = true
    await settle()
    expect(title()).toBe('one')
  })

  it('starts at `defaultCurrent`', async () => {
    mountWith({ steps, defaultCurrent: 2 })
    await settle()
    expect(title()).toBe('three')
  })

  it('shows nothing without steps, until there are some', async () => {
    const state = mountWith({})
    await settle()
    expect(getPopup()).toBeNull()
    expect(find('.vc-tour-mask')).toBeNull()
    state.steps = steps
    await settle()
    expect(title()).toBe('one')
  })
})

describe('tour target', () => {
  it('is in the hole of the mask, and has the placeholder on it', async () => {
    const [a, b] = [createTarget(10, 20, 100, 50), createTarget(200, 300, 40, 30)]
    const inner = shallowRef<HTMLElement>(b)
    const state = mountWith({ steps: [{ title: 'one', target: a }, { title: 'two', target: () => b }, { title: 'three', target: inner }, { title: 'four' }, { title: 'five', target: () => null }] })
    await settle()
    expect(hole()).toEqual(['4', '14', '112', '62', '2'])
    expect(box(placeholder())).toEqual(['4px', '14px', '112px', '62px'])
    expect(placeholder().style.position).toBe('fixed')
    expect(placeholder().style.pointerEvents).toBe('none')
    expect(find('.vc-tour-mask').style.pointerEvents).toBe('none')
    // Around it nothing can be clicked
    const areas = Array.from(document.querySelectorAll('svg > rect[pointer-events="auto"]'), rect => ['x', 'y', 'width', 'height'].map(name => rect.getAttribute(name)))
    expect(areas).toEqual([
      ['0', '0', '100%', '14'],
      ['0', '0', '4', '100%'],
      ['0', '76', '100%', 'calc(100% - 76px)'],
      ['116', '0', 'calc(100% - 116px)', '100%'],
    ])

    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(box(placeholder())).toEqual(['194px', '294px', '52px', '42px'])

    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(box(placeholder())).toEqual(['194px', '294px', '52px', '42px'])
    inner.value = a
    await settle()
    expect(box(placeholder())).toEqual(['4px', '14px', '112px', '62px'])

    // In the center without a target
    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(hole()).toBeFalsy()
    expect(box(placeholder())).toEqual(['50%', '50%', '1px', '1px'])
    expect(find('.vc-tour-mask').style.pointerEvents).toBe('auto')
    expect(document.querySelectorAll('svg > rect')).toHaveLength(1)

    fire(find('.vc-tour-next-btn'), 'click')
    await settle()
    expect(box(placeholder())).toEqual(['50%', '50%', '1px', '1px'])
    expect(state.steps).toHaveLength(5)
  })

  it('can be a component', async () => {
    const target = ref()
    const Field = defineComponent({
      setup(_, { expose }) {
        const nativeElement = ref()
        expose({ nativeElement })
        onMounted(() => nativeElement.value.getBoundingClientRect = () => new DOMRect(10, 20, 100, 50))
        return () => <label><input ref={nativeElement} /></label>
      },
    })
    mountTour(() => (
      <div>
        <Field ref={target} />
        <Tour steps={[{ title: 'one', target: () => target.value }]} />
      </div>
    ))
    await settle()
    expect(box(placeholder())).toEqual(['4px', '14px', '112px', '62px'])
  })

  it.each([
    [{ offset: 10 }, ['0', '10', '120', '70', '2']],
    [{ offset: [1, 2] as [number, number], radius: 8 }, ['9', '18', '102', '54', '8']],
    [{ offset: 0, radius: 0 }, ['10', '20', '100', '50', '0']],
    [{ radius: Number.NaN }, ['4', '14', '112', '62', '2']],
  ])('has a gap of %o around it', async (gap, expected) => {
    const state = mountWith({ steps: [{ title: 'one', target: createTarget(10, 20, 100, 50) }], gap })
    await settle()
    expect(hole()).toEqual(expected)
    state.gap = undefined
    await settle()
    expect(hole()).toEqual(['4', '14', '112', '62', '2'])
  })

  it('is followed when the window scrolls or is resized', async () => {
    const target = createTarget(10, 20, 100, 50)
    mountWith({ steps: [{ title: 'one', target }] })
    await settle()
    target.rect.left = 30
    window.dispatchEvent(new Event('resize'))
    await settle()
    expect(box(placeholder())[0]).toBe('24px')
    target.rect.left = 50
    window.dispatchEvent(new Event('scroll'))
    await settle()
    expect(box(placeholder())[0]).toBe('44px')
  })

  it('is scrolled into view', async () => {
    const target = createTarget(10, 5000, 100, 50)
    const other = createTarget(10, 20, 100, 50)
    const state = mountWith({ steps: [{ title: 'one', target }, { title: 'two', target: other }, { title: 'three', target, scrollIntoViewOptions: false }], scrollIntoViewOptions: undefined })
    await settle()
    expect(target.scrollIntoView).toHaveBeenLastCalledWith({ block: 'center', inline: 'center' })
    state.current = 1
    await settle()
    expect(other.scrollIntoView).not.toHaveBeenCalled()
    state.scrollIntoViewOptions = { block: 'start' }
    state.current = 0
    await settle()
    expect(target.scrollIntoView).toHaveBeenLastCalledWith({ block: 'start' })
    state.current = 2
    await settle()
    state.current = 1
    await settle()
    state.current = 2
    await settle()
    expect(target.scrollIntoView).toHaveBeenLastCalledWith(false)
  })

  it('has the panel at the placement', async () => {
    const onPopupAlign = vi.fn()
    const target = createTarget(100, 200, 100, 50)
    const state = mountWith({ steps: [{ title: 'one', target }], onPopupAlign })
    await settle()
    const points = () => onPopupAlign.mock.calls.at(-1)![1].points
    expect(points()).toEqual(['tc', 'bc'])
    state.placement = 'left'
    await settle()
    expect(points()).toEqual(['cr', 'cl'])
    state.steps = [{ title: 'one', target, placement: 'topLeft' }]
    await settle()
    expect(points()).toEqual(['bl', 'tl'])
    // Other placements alone do not align the panel again
    state.placement = undefined
    state.builtinPlacements = { bottom: { points: ['tl', 'tl'] } }
    state.steps = [{ title: 'one', target }]
    await settle()
    expect(points()).toEqual(['tl', 'tl'])

    const builtinPlacements = vi.fn(() => ({ bottom: { points: ['br', 'br'] } }))
    state.builtinPlacements = builtinPlacements
    state.arrow = { pointAtCenter: true }
    await settle()
    expect(points()).toEqual(['br', 'br'])
    expect(builtinPlacements).toHaveBeenLastCalledWith({ arrowPointAtCenter: true })
  })

  it('has the panel at it again after the tour was closed', async () => {
    const rect = Element.prototype.getBoundingClientRect
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (!this.isConnected || !this.classList.contains('vc-tour-target-placeholder'))
        return rect.call(this)
      const [left, top, width, height] = box(this).map(Number.parseFloat)
      return new DOMRect(left, top, width, height)
    })
    const target = createTarget(100, 200, 100, 50)
    const state = mountWith({ steps: [{ title: 'one', target }], open: true, builtinPlacements: { bottom: { points: ['tl', 'bl'] } } })
    await settle()
    const position = () => [getPopup().style.left, getPopup().style.top]
    // 6px around the target
    expect(position()).toEqual(['94px', '256px'])
    state.open = false
    await settle()
    target.rect.left = 150
    state.open = true
    await settle()
    expect(position()).toEqual(['144px', '256px'])
  })

  it('has an arrow, unless told otherwise', async () => {
    const target = createTarget(100, 200, 100, 50)
    const state = mountWith({ steps: [{ title: 'one', target }] })
    await settle()
    const hasArrow = () => !!find('.vc-tour-arrow')
    expect(hasArrow()).toBe(true)
    state.arrow = false
    await settle()
    expect(hasArrow()).toBe(false)
    state.steps = [{ title: 'one', target, arrow: true }]
    await settle()
    expect(hasArrow()).toBe(true)
    state.steps = [{ title: 'one' }]
    await settle()
    expect(hasArrow()).toBe(false)
  })
})

describe('tour mask', () => {
  it('can be changed, or left out', async () => {
    const target = createTarget(10, 20, 100, 50)
    const state = mountWith({ steps: [{ title: 'one', target }] })
    await settle()
    const fill = () => find('svg > rect')?.getAttribute('fill')
    expect(fill()).toBe('rgba(0,0,0,0.5)')
    expect(find('svg > rect').getAttribute('mask')).toBe(`url(#${find('mask').id})`)
    state.mask = { color: 'red', style: { opacity: 0.3 } }
    await settle()
    expect(fill()).toBe('red')
    expect(find('.vc-tour-mask').style.opacity).toBe('0.3')
    state.steps = [{ title: 'one', target, mask: false }]
    await settle()
    expect(find('.vc-tour-mask svg')).toBeNull()
    expect(find('.vc-tour-mask').style.opacity).toBe('')
    expect(find('.vc-tour-mask').style.pointerEvents).toBe('none')
    state.disabledInteraction = true
    await settle()
    expect(find('.vc-tour-mask').style.pointerEvents).toBe('auto')
  })

  it.each([
    [undefined, false],
    [true, true],
    [{ placeholder: true }, true],
    [{ placeholder: false }, false],
  ])('animates with %o: %s', async (animated, expected) => {
    mountWith({ steps: [{ title: 'one', target: createTarget(10, 20, 100, 50) }], animated })
    await settle()
    expect(find('mask rect:nth-of-type(2)').getAttribute('class') ?? '').toBe(expected ? 'vc-tour-placeholder-animated' : '')
  })

  it('locks the scroll of the page while it is open', async () => {
    const state = mountWith({ steps, open: true })
    await settle()
    expect(find('style')?.textContent ?? document.head.textContent).toContain('overflow-y: hidden')
    state.open = false
    await settle()
    expect(document.head.textContent).not.toContain('overflow-y: hidden')
  })
})

describe('tour container', () => {
  it('is what `getPopupContainer` returns', async () => {
    mountTour(() => (
      <div>
        <div class="box" />
        <Tour steps={steps} getPopupContainer={() => find('.box')} />
      </div>
    ))
    await settle()
    for (const selector of ['.vc-tour', '.vc-tour-mask', '.vc-tour-target-placeholder'])
      expect(find(`.box ${selector}`)).toBeTruthy()
  })

  it('is the place of the tour itself with `false`', async () => {
    const target = createTarget(110, 220, 100, 50)
    target.rect.top = 5000
    mountTour(() => (
      <div class="box">
        <Tour steps={[{ title: 'one', target }]} getPopupContainer={false} />
      </div>
    ))
    find('.box').getBoundingClientRect = () => new DOMRect(100, 4900, 500, 500)
    await settle()
    window.dispatchEvent(new Event('resize'))
    await settle()
    expect(find('.box > .vc-tour')).toBeTruthy()
    expect(find('.box > .vc-tour-mask').style.position).toBe('absolute')
    expect(placeholder().parentElement).toBe(find('.box'))
    expect(placeholder().style.position).toBe('absolute')
    expect(box(placeholder())).toEqual(['4px', '94px', '112px', '62px'])
    expect(target.scrollIntoView).not.toHaveBeenCalled()
    expect(document.head.textContent).not.toContain('overflow-y: hidden')
  })
})

describe('tour keyboard', () => {
  it('goes through the steps and closes', async () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    mountWith({ steps, onChange, onClose })
    await settle()
    expect(pressKey('ArrowLeft').defaultPrevented).toBe(false)
    expect(pressKey('ArrowRight').defaultPrevented).toBe(true)
    await settle()
    expect(title()).toBe('two')
    pressKey('ArrowRight')
    pressKey('ArrowRight')
    pressKey('ArrowLeft')
    await settle()
    expect(title()).toBe('two')
    expect(onChange.mock.calls).toEqual([[1], [2], [1]])

    // Not while something is edited
    const input = document.body.appendChild(document.createElement('input'))
    pressKey('ArrowRight', input)
    expect(onChange).toHaveBeenCalledTimes(3)

    expect(pressKey('Escape').defaultPrevented).toBe(true)
    await settle()
    expect(shownText()).toBeUndefined()
    expect(onClose.mock.calls).toEqual([[1]])
    pressKey('ArrowRight')
    expect(onChange).toHaveBeenCalledTimes(3)
  })

  it('can be turned off, and closes only what is closable', async () => {
    const onClose = vi.fn()
    const state = mountWith({ steps, keyboard: false, onClose })
    await settle()
    pressKey('ArrowRight')
    pressKey('Escape')
    await settle()
    expect(title()).toBe('one')
    state.keyboard = true
    state.closable = false
    await settle()
    expect(find('.vc-tour-close')).toBeNull()
    pressKey('Escape')
    await settle()
    expect(title()).toBe('one')
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('tour renderPanel', () => {
  it('gets the step with everything in it, and the handlers', async () => {
    const onFinish = vi.fn()
    const renderPanel = vi.fn((panel: any, current: number) => (
      <div class="panel">
        {`${current}/${panel.total} ${panel.prefixCls} ${panel.title} ${panel.cover} ${panel.closable?.closeIcon}`}
        <button class="next" onClick={() => panel.onNext()} />
        <button class="prev" onClick={() => panel.onPrev()} />
        <button class="finish" onClick={() => panel.onFinish()} />
      </div>
    ))
    mountWith({ steps: [{ title: 'one', cover: 'c1' }, { title: 'two', cover: 'c2', closeIcon: 'x' }] as any, renderPanel, onFinish })
    await settle()
    expect(text('.panel')).toBe('0/2 vc-tour one c1 undefined')
    expect(find('.vc-tour-panel')).toBeNull()
    fire(find('.next'), 'click')
    await settle()
    expect(text('.panel')).toBe('1/2 vc-tour two c2 x')
    const panel = renderPanel.mock.calls.at(-1)![0]
    expect({ ...panel }).toMatchObject({ title: 'two', cover: 'c2', current: 1, total: 2 })
    fire(find('.prev'), 'click')
    await settle()
    expect(text('.panel')).toContain('one')
    fire(find('.finish'), 'click')
    await settle()
    expect(getPopup()).toBeNull()
    expect(onFinish).toHaveBeenCalledTimes(1)
  })

  it('can be added and removed', async () => {
    const state = mountWith({ steps })
    await settle()
    state.renderPanel = panel => <i class="own">{panel.title}</i>
    await settle()
    expect(find('.vc-tour-panel')).toBeNull()
    expect(text('.own')).toBe('one')
    state.renderPanel = () => 'text'
    await settle()
    expect(shownText()).toBe('text')
    state.renderPanel = undefined
    await settle()
    expect(find('.own')).toBeNull()
    expect(title()).toBe('one')
  })

  it('can be the `panel` slot', async () => {
    const renderPanel = vi.fn()
    mountTour(() => (
      <Tour steps={steps} renderPanel={renderPanel}>
        {{ panel: (panel: any) => <i class="own" onClick={panel.onNext}>{`${panel.current} ${panel.title}`}</i> }}
      </Tour>
    ))
    await settle()
    expect(text('.own')).toBe('0 one')
    fire(find('.own'), 'click')
    await settle()
    expect(text('.own')).toBe('1 two')
    expect(find('.vc-tour-panel')).toBeNull()
    expect(renderPanel).not.toHaveBeenCalled()
  })

  it('renders a component, which is kept unless its key changes', async () => {
    const onPanelMounted = vi.fn()
    const Panel = defineComponent({
      props: { title: null },
      setup(props) {
        onMounted(onPanelMounted)
        return () => <i class="own">{props.title}</i>
      },
    })
    const state = mountWith({ steps, current: 0, renderPanel: panel => <Panel title={panel.title} /> })
    await settle()
    state.current = 1
    await settle()
    expect(text('.own')).toBe('two')
    // In Vapor a render function creates its nodes again
    if (!isVapor)
      expect(onPanelMounted).toHaveBeenCalledTimes(1)

    state.renderPanel = (panel, current) => <Panel key={current} title={panel.title} />
    await settle()
    const count = onPanelMounted.mock.calls.length
    state.current = 0
    await settle()
    expect(text('.own')).toBe('one')
    expect(onPanelMounted).toHaveBeenCalledTimes(count + 1)
  })
})

describe('tour attributes', () => {
  it('passes listeners to the placeholder, as they come and go', async () => {
    const onClick = vi.fn()
    const state = mountWith({ steps, onClick })
    await settle()
    fire(placeholder(), 'click')
    expect(onClick).toHaveBeenCalledTimes(1)
    delete state.onClick
    await nextTick()
    fire(placeholder(), 'click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
