import type { Color } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, ref } from 'vue'
import ColorPicker, { ColorBlock, Picker, Slider } from '../src'
import { generateColor } from '../src/util'

const isVapor = !!(ColorPicker as any).__vapor
const blue = '#1677ff'

async function key(el: Element, k: string) {
  el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
  el.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true }))
  await nextTick()
}

describe('color-picker rendering', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('puts attributes, class and style on the root', async () => {
    const attrs = ref<Record<string, any>>({ 'class': 'custom', 'style': { width: '10px' }, 'data-a': '1' })
    const disabled = ref(false)
    const wrapper = mount(() => <ColorPicker {...attrs.value} disabled={disabled.value} prefixCls="cp" />)
    const root = () => wrapper.find('.cp-panel')
    expect(root().classes()).toContain('custom')
    expect(root().attributes('style')).toBe('width: 10px;')
    expect(root().attributes('data-a')).toBe('1')
    expect(root().classes()).not.toContain('cp-panel-disabled')

    attrs.value = { 'data-b': '2' }
    disabled.value = true
    await nextTick()
    expect(root().classes()).toEqual(['cp-panel', 'cp-panel-disabled'])
    expect(root().attributes('data-a')).toBeUndefined()
    expect(root().attributes('data-b')).toBe('2')
  })

  it('removes the alpha slider with disabledAlpha', async () => {
    const disabledAlpha = ref(true)
    const wrapper = mount(() => <ColorPicker disabledAlpha={disabledAlpha.value} />)
    expect(wrapper.find('.vc-color-picker-slider-alpha').exists()).toBe(false)
    expect(wrapper.find('.vc-color-picker-slider-group').classes()).toContain('vc-color-picker-slider-group-disabled-alpha')

    disabledAlpha.value = false
    await nextTick()
    expect(wrapper.find('.vc-color-picker-slider-alpha').exists()).toBe(true)
    expect(wrapper.find('.vc-color-picker-slider-group').classes()).toEqual(['vc-color-picker-slider-group'])
  })

  it('sets the range of an input before its value', () => {
    const wrapper = mount(() => <ColorPicker defaultValue="hsb(300, 100%, 100%)" />)
    const hue = wrapper.find<HTMLInputElement>('.vc-color-picker-slider-hue input').element
    // 100 with the default `max`
    expect(hue.value).toBe('300')
    expect(hue.style.opacity).toBe('0')
  })

  // In Vapor the default node is no vnode, so it can be neither cloned nor the child of one
  it.skipIf(isVapor)('passes a vnode to panelRender and keeps it working', async () => {
    const onChange = vi.fn()
    const title = ref('A')
    const panelRender = (panel: any) => (
      <section class="wrap">
        <h1>{title.value}</h1>
        {panel}
      </section>
    )
    const wrapper = mount(() => <ColorPicker defaultValue={blue} panelRender={panelRender} onChange={onChange} />, { attachTo: document.body })
    const section = wrapper.find('.vc-color-picker-panel > .wrap')
    expect(section.findAll('.wrap > *').map(item => item.element.tagName + item.element.className)).toEqual([
      'H1',
      'DIVvc-color-picker-select',
      'DIVvc-color-picker-slider-container',
    ])

    await key(wrapper.find('.vc-color-picker-select input').element, 'ArrowRight')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.vc-color-picker-select input').attributes('aria-valuetext')).toBe('Saturation: 92%')

    const { element } = wrapper.find('.vc-color-picker-select')
    title.value = 'B'
    await nextTick()
    expect(wrapper.find('h1').text()).toBe('B')
    expect(wrapper.find('.vc-color-picker-select').element).toBe(element)
  })

  it.skipIf(isVapor)('accepts a clone of the panel from panelRender', () => {
    const wrapper = mount(() => <ColorPicker panelRender={panel => cloneVNode(panel)} />)
    expect(wrapper.findAll('.vc-color-picker-select')).toHaveLength(1)
  })

  it('accepts a list with the panel, text and nothing from panelRender', async () => {
    const mode = ref('list')
    const panelRender = (panel: any) => mode.value === 'list' ? [<h1>title</h1>, panel] : mode.value === 'text' ? 'text' : null
    const wrapper = mount(() => <ColorPicker panelRender={panelRender as any} />)
    const getContent = () => Array.from(wrapper.find('.vc-color-picker-panel').element.children, el => el.className || el.tagName)
    const content = ['H1', 'vc-color-picker-select', 'vc-color-picker-slider-container']
    expect(getContent()).toEqual(content)
    await key(wrapper.find('.vc-color-picker-select input').element, 'ArrowRight')
    expect(wrapper.find('.vc-color-picker-select input').attributes('aria-valuetext')).toBe('Saturation: 92%')
    mode.value = 'text'
    await nextTick()
    expect(wrapper.find('.vc-color-picker-panel').text()).toBe('text')
    mode.value = 'none'
    await nextTick()
    expect(wrapper.find('.vc-color-picker-panel').element.children).toHaveLength(0)
    expect(wrapper.find('.vc-color-picker-panel').text()).toBe('')
    mode.value = 'list'
    await nextTick()
    expect(getContent()).toEqual(content)
  })

  it('renders both sliders with components.slider', async () => {
    const received: any[] = []
    const CustomSlider = defineComponent({
      inheritAttrs: false,
      setup(_, { attrs }) {
        return () => {
          received.push(attrs)
          return (
            <button class={`custom-${attrs.type}`} onClick={() => (attrs as any).onChange(50)}>
              {Math.round(attrs.value as number)}
            </button>
          )
        }
      },
    })
    const onChange = vi.fn()
    const wrapper = mount(() => (
      <ColorPicker defaultValue={blue} components={{ slider: CustomSlider as any }} onChange={onChange} />
    ))
    expect(wrapper.find('.vc-color-picker-slider').exists()).toBe(false)
    // Named like the props, as nothing declares them here
    expect(Object.keys(received[0]!).sort()).toEqual([
      'aria-label',
      'color',
      'colors',
      'disabled',
      'max',
      'onChange',
      'onChangeComplete',
      'prefixCls',
      'type',
      'value',
    ])
    expect(received[0]).toMatchObject({ 'type': 'hue', 'max': 359, 'prefixCls': 'vc-color-picker', 'aria-label': 'Hue' })
    expect(received[1]).toMatchObject({ 'type': 'alpha', 'value': 100, 'aria-label': 'Alpha' })

    await wrapper.find('.custom-alpha').trigger('click')
    expect((onChange.mock.calls[0]![0] as Color).a).toBe(0.5)
    expect(onChange.mock.calls[0]![1]).toEqual({ type: 'alpha', value: 50 })
    expect(wrapper.find('.custom-alpha').text()).toBe('50')
  })

  it('emits change before update:value', async () => {
    const calls: string[] = []
    const wrapper = mount(() => (
      <ColorPicker
        defaultValue={blue}
        onChange={() => calls.push('change')}
        onUpdate:value={() => calls.push('update')}
        onChangeComplete={() => calls.push('complete')}
      />
    ))
    await key(wrapper.find('.vc-color-picker-slider-hue input').element, 'ArrowRight')
    expect(calls).toEqual(['change', 'update', 'complete'])
  })

  it('keeps a controlled value and follows it', async () => {
    const value = ref<string>(blue)
    const wrapper = mount(() => <ColorPicker value={value.value} />)
    const hue = () => wrapper.find('.vc-color-picker-slider-hue input').element as HTMLInputElement
    expect(hue().value).toBe('215')
    await key(hue(), 'ArrowRight')
    expect((wrapper.find('.vc-color-picker-color-block-inner').element as HTMLElement).style.background).toBe('rgb(22, 119, 255)')
    value.value = '#ff0000'
    await nextTick()
    expect(hue().value).toBe('0')
  })

  it('exports standalone parts that take attributes', async () => {
    const onMousedown = vi.fn()
    const onChange = vi.fn()
    const color = generateColor(blue)
    const wrapper = mount(() => (
      <div>
        <Picker {...{ 'data-part': 'picker', 'class': 'mine', onMousedown }} color={color} prefixCls="cp" onChange={onChange} />
        <Slider
          {...{ 'data-part': 'slider' }}
          color={color}
          prefixCls="cp"
          type="alpha"
          value={100}
          colors={[{ percent: 0, color: 'red' }, { percent: 100, color: 'rgba(0, 0, 255, 0.5)' }]}
          onChange={onChange}
        />
      </div>
    ))
    const picker = wrapper.find('[data-part=picker]')
    expect(picker.classes()).toEqual(['cp-select', 'mine'])
    await picker.trigger('mousedown')
    expect(onMousedown).toHaveBeenCalledTimes(1)
    const slider = wrapper.find('[data-part=slider]')
    expect(slider.classes()).toEqual(['cp-slider', 'cp-slider-alpha'])
    await key(slider.find('input').element, 'ArrowLeft')
    expect(onChange).toHaveBeenLastCalledWith(99)
  })

  it('switches a color block between a button and a div', async () => {
    const onClick = ref<undefined | (() => void)>(() => {})
    const wrapper = mount(() => (
      <ColorBlock color="red" prefixCls="cp" innerClassName="inner" innerStyle={{ width: '1px' }} data-x="1" {...(onClick.value && { onClick: onClick.value })} />
    ))
    const block = () => wrapper.find('.cp-color-block')
    expect(block().element.tagName).toBe('BUTTON')
    onClick.value = undefined
    await nextTick()
    expect(block().element.tagName).toBe('DIV')
    expect(block().attributes()).toEqual({ 'class': 'cp-color-block', 'data-x': '1' })
    expect(block().find('.inner').attributes('style')).toBe('background: red; width: 1px;')
  })

  it('does not render a component registered as Button', () => {
    const wrapper = mount(() => <ColorBlock color="red" prefixCls="cp" {...{ onClick: () => {} }} />, {
      global: { components: { Button: () => 'wrong', Div: () => 'wrong', Span: () => 'wrong' } },
    })
    expect(wrapper.text()).toBe('')
    expect(wrapper.find('button').exists()).toBe(true)
  })
})
