import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, onMounted, onUnmounted } from 'vue'
import Select from '../src'

const isVapor = !!(Select as any).__vapor
const options = ['a', 'b', 'c'].map(value => ({ value, label: `Label ${value}` }))

let wrapper: any
async function mountSelect(props: Record<string, any>) {
  wrapper = mount(Select as any, { attachTo: document.body, props: { options, virtual: false, ...props } })
  await nextTick()
  return wrapper
}
async function setProps(props: Record<string, any>) {
  await wrapper.setProps(props)
  await nextTick()
}

const query = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)
const queryAll = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
const texts = (selector: string) => queryAll(selector).map(node => node.textContent)

async function press(key: string, keyCode: number) {
  query('input')!.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, which: keyCode, bubbles: true, cancelable: true } as any))
  await nextTick()
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

describe('custom content of a select', () => {
  it('gives tagRender the state of the tag, and closes by onClose', async () => {
    const onChange = vi.fn()
    const tagRender = vi.fn(({ label, value, index, closable, disabled, isMaxTag, onClose }: any) => (
      <b class="tag" data-info={[value, index, closable, disabled, isMaxTag].join()} onClick={onClose}>{label}</b>
    ))
    await mountSelect({
      mode: 'multiple',
      options: [options[0], { ...options[1], disabled: true }, options[2]],
      defaultValue: ['a', 'b', 'c'],
      maxTagCount: 2,
      tagRender,
      onChange,
    })
    const infos = () => queryAll('.tag').map(tag => `${tag.dataset.info}:${tag.textContent}`)
    expect(infos()).toEqual(['a,0,true,false,false:Label a', 'b,1,false,true,false:Label b', ',0,false,false,true:+ 1 ...'])

    queryAll('.tag')[0].click()
    await nextTick()
    expect(onChange.mock.calls[0][0]).toEqual(['b', 'c'])
    expect(infos()).toEqual(['b,0,false,true,false:Label b', 'c,1,true,false,false:Label c'])

    await setProps({ tagRender: undefined })
    expect(texts('.vc-select-selection-item-content')).toEqual(['Label b', 'Label c'])
  })

  it('opens by a press on a custom tag', async () => {
    const onPopupVisibleChange = vi.fn()
    await mountSelect({ mode: 'multiple', value: ['a'], tagRender: () => <b class="tag" />, onPopupVisibleChange })
    query('.tag')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
    await nextTick()
    expect(onPopupVisibleChange.mock.calls).toEqual([[true]])
  })

  it.each([
    ['text', (value: string) => `<${value}>`],
    ['a vnode', (value: string) => <i>{`<${value}>`}</i>],
  ])('shows what labelRender returns as %s', async (_, content) => {
    const labelRender = vi.fn(({ value }: any) => content(value) as any)
    await mountSelect({ value: 'a', labelRender })
    expect(query('.vc-select-content')!.textContent).toBe('<a>')
    expect(labelRender.mock.calls[0][0]).toMatchObject({ label: 'Label a', value: 'a' })

    await setProps({ value: 'b' })
    expect(query('.vc-select-content')!.textContent).toBe('<b>')
    await setProps({ mode: 'multiple', value: ['b', 'c'] })
    expect(texts('.vc-select-selection-item-content')).toEqual(['<b>', '<c>'])
    await setProps({ labelRender: undefined })
    expect(texts('.vc-select-selection-item-content')).toEqual(['Label b', 'Label c'])
  })

  it('renders options by optionRender, and mounts them once', async () => {
    const mounted = vi.fn()
    const unmounted = vi.fn()
    const Content = defineComponent({
      props: ['text'],
      setup(props) {
        onMounted(mounted)
        onUnmounted(unmounted)
        return () => <i>{props.text}</i>
      },
    })
    const optionRender = (option: any, { index }: any) => <Content text={`${index}:${option.value}:${option.label}:${option.data.value}`} />
    await mountSelect({ open: true, value: 'a', optionRender })
    const content = () => texts('.vc-select-item-option-content')
    expect(content()).toEqual(['0:a:Label a:a', '1:b:Label b:b', '2:c:Label c:c'])
    expect(mounted).toHaveBeenCalledTimes(3)

    queryAll('.vc-select-item-option')[1].click()
    await nextTick()
    expect(mounted).toHaveBeenCalledTimes(3)
    expect(unmounted).toHaveBeenCalledTimes(0)

    await setProps({ optionRender: undefined })
    expect(content()).toEqual(['Label a', 'Label b', 'Label c'])
    expect(unmounted).toHaveBeenCalledTimes(3)
  })

  it('gives maxTagPlaceholder the values that are left out', async () => {
    const maxTagPlaceholder = (omitted: any[]) => `more ${omitted.map(({ value }) => value).join()}`
    await mountSelect({ mode: 'multiple', value: ['a', 'b', 'c'], maxTagCount: 1, maxTagPlaceholder })
    const rest = () => query('.vc-select-content-item-rest')!
    expect(rest().textContent).toBe('more b,c')
    expect(rest().querySelector('.vc-select-selection-item')!.getAttribute('title')).toBe('more b,c')

    await setProps({ maxTagCount: 2 })
    expect(rest().textContent).toBe('more c')
    await setProps({ maxTagPlaceholder: <em>all</em> })
    expect(rest().querySelector('em')!.textContent).toBe('all')
    await setProps({ maxTagPlaceholder: undefined })
    expect(rest().textContent).toBe('+ 1 ...')
    await setProps({ maxTagCount: 3 })
    expect(rest()).toBe(null)
  })

  it('disables the other options at maxCount', async () => {
    const onChange = vi.fn()
    await mountSelect({ mode: 'multiple', open: true, defaultValue: ['a'], maxCount: 2, onChange })
    const disabled = () => queryAll('.vc-select-item-option').map(option => [option.className.includes('-disabled'), option.getAttribute('aria-disabled')].join())
    expect(disabled()).toEqual(['false,false', 'false,false', 'false,false'])

    queryAll('.vc-select-item-option')[1].click()
    await nextTick()
    expect(disabled()).toEqual(['false,false', 'false,false', 'true,true'])
    queryAll('.vc-select-item-option')[2].click()
    await nextTick()
    expect(onChange).toHaveBeenCalledTimes(1)

    queryAll('.vc-select-item-option')[0].click()
    await nextTick()
    expect(onChange.mock.calls[1][0]).toEqual(['b'])
    expect(disabled()).toEqual(['false,false', 'false,false', 'false,false'])
  })

  it('cuts long tags', async () => {
    await mountSelect({ mode: 'multiple', value: ['a'], maxTagTextLength: 3 })
    expect(texts('.vc-select-selection-item-content')).toEqual(['Lab...'])
    expect(query('.vc-select-selection-item')!.title).toBe('Label a')
  })

  it('puts the list where popupRender says, and still controls it', async () => {
    const onChange = vi.fn()
    await mountSelect({
      open: true,
      onChange,
      popupRender: (menu: any) => [menu, <footer>footer</footer>],
    })
    expect(query('.vc-select-dropdown footer')!.textContent).toBe('footer')
    expect(queryAll('.vc-select-item-option')).toHaveLength(3)

    await press('ArrowDown', 40)
    expect(query('.vc-select-item-option-active')!.textContent).toContain('Label b')
    await press('Enter', 13)
    expect(onChange.mock.calls[0][0]).toBe('b')

    await setProps({ popupRender: undefined })
    expect(query('.vc-select-dropdown footer')).toBe(null)
    expect(queryAll('.vc-select-item-option')).toHaveLength(3)
  })

  // In Vapor it gets a component, which cannot be the child of a vnode
  it.skipIf(isVapor)('gives popupRender a vnode that can be wrapped and cloned', async () => {
    await mountSelect({ open: true, popupRender: (menu: any) => <section>{menu}</section> })
    expect(queryAll('section .vc-select-item-option')).toHaveLength(3)
    await setProps({ popupRender: (menu: any) => <article>{cloneVNode(menu)}</article> })
    expect(queryAll('article .vc-select-item-option')).toHaveLength(3)
    await press('ArrowDown', 40)
    expect(query('.vc-select-item-option-active')!.textContent).toContain('Label b')
  })

  it('shows the suffix by its state, and marks the root', async () => {
    const suffix = vi.fn(({ open, showSearch, loading, searchValue }: any) => <i>{[open, showSearch, loading, searchValue].join()}</i>)
    await mountSelect({ suffix, showSearch: true, loading: false, open: false })
    const root = query('.vc-select')!
    expect(query('.vc-select-suffix')!.textContent).toBe('false,true,false,')
    expect(root.className).toContain('vc-select-show-arrow')

    await setProps({ open: true, loading: true, searchValue: 'x' })
    expect(query('.vc-select-suffix')!.textContent).toBe('true,true,true,x')
    expect(query('.vc-select-suffix')!.className).toContain('vc-select-suffix-loading')

    await setProps({ suffix: undefined, suffixIcon: 'icon' })
    expect(query('.vc-select-suffix')!.textContent).toBe('icon')
    await setProps({ suffixIcon: undefined })
    expect(query('.vc-select-suffix')).toBe(null)
    expect(root.className).not.toContain('vc-select-show-arrow')
  })

  it('shows prefix and placeholder of any kind', async () => {
    await mountSelect({ prefix: <b>P</b>, placeholder: <u>none</u> })
    expect(query('.vc-select-prefix b')!.textContent).toBe('P')
    expect(query('.vc-select-placeholder u')!.textContent).toBe('none')
    await setProps({ prefix: 'text', placeholder: 0 })
    expect(query('.vc-select-prefix')!.textContent).toBe('text')
    expect(query('.vc-select-placeholder')!.textContent).toBe('0')
    await setProps({ prefix: null, value: 'a' })
    expect(query('.vc-select-prefix')).toBe(null)
    expect(query('.vc-select-placeholder')).toBe(null)
  })

  it('shows the icon of selected options, or of all when it is a function', async () => {
    await mountSelect({ open: true, value: 'b' })
    const states = () => queryAll('.vc-select-item-option').map(option => option.querySelector('.vc-select-item-option-state')?.textContent ?? null)
    expect(states()).toEqual(['', '✓', ''])

    await setProps({ menuItemSelectedIcon: <i>on</i> })
    expect(states()).toEqual([null, 'on', null])
    await setProps({ menuItemSelectedIcon: ({ value, isSelected }: any) => `${value}${isSelected}` })
    expect(states()).toEqual(['afalse', 'btrue', 'cfalse'])
    await setProps({ value: 'c' })
    expect(states()).toEqual(['afalse', 'bfalse', 'ctrue'])
  })

  it('shows what notFoundContent is', async () => {
    await mountSelect({ open: true, options: [], notFoundContent: <i>nothing</i> })
    expect(query('.vc-select-item-empty i')!.textContent).toBe('nothing')
    await setProps({ notFoundContent: 'empty' })
    expect(query('.vc-select-item-empty')!.textContent).toBe('empty')
  })

  it('leaves popupStyle alone', async () => {
    const popupStyle = { color: 'red' }
    await mountSelect({ open: true, popupStyle, popupMatchSelectWidth: 123 })
    expect(query('.vc-select-dropdown')!.style.width).toBe('123px')
    expect(query('.vc-select-dropdown')!.style.color).toBe('red')
    expect(popupStyle).toEqual({ color: 'red' })
  })

  it('drops the style together with a new attribute', async () => {
    await mountSelect({ style: { color: 'red' } })
    await setProps({ style: undefined, role: undefined })
    expect(query('.vc-select')!.style.color).toBe('')
  })
})
