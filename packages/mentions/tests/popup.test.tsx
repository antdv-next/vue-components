import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive, shallowRef } from 'vue'
import Mentions, { Option, useUnstableContextProvider } from '../src'
import { fireKey, flush, getActive, getField, getItems, getList, getMark, getMeasure, getPopup, getTexts, press, settle, type } from './utils'

const isVapor = !!(Mentions as any).__vapor
const options = [
  { value: 'light', label: 'Light' },
  { value: 'bamboo', label: 'Bamboo' },
]

let wrapper: any

function render(props: Record<string, any> = {}) {
  const state = reactive<Record<string, any>>({ options, ...props })
  wrapper = mount(() => <Mentions {...state} />, { attachTo: document.body })
  return state
}

// Vue ignores an event of the same millisecond as its listener
beforeEach(() => new Promise(resolve => setTimeout(resolve, 2)))

afterEach(async () => {
  wrapper?.unmount()
  wrapper = undefined
  await settle(0)
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('mentions popup', () => {
  it.each([
    [undefined, undefined, 'bottomRight'],
    ['bottom', 'ltr', 'bottomRight'],
    ['bottom', 'rtl', 'bottomLeft'],
    ['top', undefined, 'topRight'],
    ['top', 'rtl', 'topLeft'],
  ])('is placed by placement=%s and direction=%s', async (placement, direction, name) => {
    const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height, left: x, top: y, right: x + width, bottom: y + height })
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(1000)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.tagName === 'SPAN')
        return rect(500, 500, 10, 20) as any
      const left = Number.parseFloat((this as HTMLElement).style.left) || 0
      const top = Number.parseFloat((this as HTMLElement).style.top) || 0
      return this === getPopup() ? rect(left, top, 100, 100) as any : rect(0, 0, 1000, 1000) as any
    })
    render({ placement, direction })
    await type('@')
    await settle()
    expect(getPopup()!.className).toContain(`vc-mentions-dropdown-placement-${name}`)
    const [left, top] = [name.endsWith('Right') ? 510 : 400, name.startsWith('top') ? 396 : 524]
    expect(getPopup()!.style.cssText).toContain(`left: ${left}px; top: ${top}px;`)
  })

  it('gets its classes, styles and container', async () => {
    const container = document.body.appendChild(document.createElement('section'))
    const state = render({
      prefixCls: 'my',
      popupClassName: 'one',
      classNames: { popup: 'two' },
      styles: { popup: { zIndex: 7 } },
      getPopupContainer: () => container,
    })
    await type('@')
    await settle()
    const popup = container.querySelector<HTMLElement>('.my-dropdown')!
    expect(popup.className).toMatch(/^my-dropdown one two/)
    expect(popup.style.zIndex).toBe('7')
    expect(container.querySelector('.my-dropdown-menu')!.children[0]!.className).toContain('my-dropdown-menu-item-active')
    expect(document.querySelector('.my-measure')).toBeTruthy()

    state.popupClassName = 'three'
    state.classNames = undefined
    state.styles = { popup: { zIndex: 8 } }
    await flush()
    expect(popup.className).toMatch(/^my-dropdown three/)
    expect(popup.style.zIndex).toBe('8')
  })

  it('renders each kind of label', async () => {
    const onSelect = vi.fn()
    const state = render({
      onSelect,
      filterOption: false,
      options: [
        { value: 'a', label: <b>A</b>, class: 'c', style: { color: 'red' } },
        { value: 'b', label: 0 },
        { value: 'c' },
      ],
    })
    await type('@')
    expect(getTexts()).toEqual(['A', '0', ''])
    expect(getItems()[0]!.querySelector('b')).toBeTruthy()
    expect(getItems()[0]!.classList).toContain('c')
    expect(getItems()[0]!.style.color).toBe('red')

    state.options = [{ value: 'b', label: 'B' }, { value: 'a', label: 'a', disabled: true }, { value: 'd', label: <i>D</i> }]
    await flush()
    expect(getTexts()).toEqual(['B', 'a', 'D'])
    expect(getItems()[1]!.classList).not.toContain('c')
    expect(getItems()[1]!.getAttribute('aria-disabled')).toBe('true')
    expect(getItems()[2]!.querySelector('i')).toBeTruthy()
    await press('Enter')
    expect(onSelect.mock.calls[0]![0].value).toBe('b')
  })

  it('tells when nothing is found', async () => {
    const state = render({ options: [] })
    await type('@')
    expect(getTexts()).toEqual(['Not Found'])
    expect(getItems()[0]!.classList).toContain('vc-mentions-dropdown-menu-item-disabled')
    state.notFoundContent = <b>nothing</b>
    await flush()
    expect(getItems()[0]!.querySelector('b')!.textContent).toBe('nothing')
    state.notFoundContent = undefined
    await flush()
    expect(getTexts()).toEqual(['Not Found'])
    getItems()[0]!.click()
    await flush()
    expect(getField().value).toBe('@')
    state.options = options
    await flush()
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
    expect(getActive()).toEqual(['Light'])
  })

  it('renders popupRender around the menu', async () => {
    const popupRender = vi.fn((menu: any) => [<i class="before">before</i>, menu])
    const state = render({ popupRender })
    expect(popupRender).not.toHaveBeenCalled()
    await type('@')
    expect(getPopup()!.querySelector('.before')).toBeTruthy()
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
    await press('ArrowDown')
    expect(getActive()).toEqual(['Bamboo'])
    state.options = [...options, { value: 'cat', label: 'Cat' }]
    await flush()
    expect(getTexts()).toEqual(['Light', 'Bamboo', 'Cat'])
    getItems()[2]!.click()
    await flush()
    expect(getField().value).toBe('@cat ')

    await type('@')
    state.popupRender = () => 'text'
    await flush()
    expect(getPopup()!.textContent).toBe('text')
    state.popupRender = undefined
    await flush()
    expect(getPopup()!.querySelector('.before')).toBeNull()
    expect(getTexts()).toEqual(['Light', 'Bamboo', 'Cat'])
  })

  it('follows what popupRender reads', async () => {
    const title = shallowRef('one')
    render({ popupRender: (menu: any) => [<i class="title">{title.value}</i>, menu] })
    await type('@')
    title.value = 'two'
    await flush()
    expect(getPopup()!.querySelector('.title')!.textContent).toBe('two')
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
    await press('ArrowDown')
    expect(getActive()).toEqual(['Bamboo'])
  })

  it('goes away along with the component', async () => {
    render()
    await type('@')
    expect(getPopup()).toBeTruthy()
    wrapper.unmount()
    wrapper = undefined
    await settle()
    expect(getPopup()).toBeNull()
  })
})

describe('mentions unstable context', () => {
  it('shows the popup at the last prefix as long as it says so', async () => {
    const open = shallowRef(true)
    const onChange = vi.fn()
    const Host = defineComponent(() => {
      useUnstableContextProvider({ open })
      return () => <Mentions options={options} prefix={['#', '@']} defaultValue="hi @ all @" onChange={onChange} />
    })
    wrapper = mount(Host, { attachTo: document.body })
    await settle()
    expect(getMark()).toEqual(['hi @ all ', '@'])
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
    // Even though it is not measuring by itself
    await press('Escape')
    expect(getMeasure()).toBeTruthy()
    getItems()[1]!.click()
    await flush()
    expect(onChange).toHaveBeenCalledWith('hi @ all @bamboo ')
    expect(getMark()).toEqual(['hi @ all ', '@'])

    open.value = false
    await flush()
    expect(getMeasure()).toBeNull()
    open.value = true
    await flush()
    expect(getMeasure()).toBeTruthy()
  })

  it('goes back to its own active option once one is selected by a key in the list', async () => {
    // The list only moves the focus to what is visible
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    const Host = defineComponent(() => {
      useUnstableContextProvider({ open: shallowRef(true) })
      return () => <Mentions options={options} defaultValue="hi @" />
    })
    wrapper = mount(Host, { attachTo: document.body })
    await settle()
    getList().focus()
    fireKey('keydown', 'ArrowDown', getList())
    await settle()
    expect(document.activeElement).toBe(getItems()[1])
    expect(getActive()).toEqual(['Bamboo'])
    fireKey('keydown', 'Enter', getItems()[1])
    await settle()
    expect(getField().value).toContain('@bamboo ')
    // What Enter would select in the field now
    expect(getActive()).toEqual(['Light'])
  })
})

describe('mentions options as children', () => {
  const mountChildren = (state: Record<string, any>) => {
    wrapper = mount(() => (
      <Mentions options={state.options} notFoundContent="none" suffix={state.suffix}>
        {state.list.map((item: any) => <Option key={item.id} {...item.props} value={item.id}>{item.content}</Option>)}
        {state.last && <Option value="last">Last</Option>}
      </Mentions>
    ), { attachTo: document.body })
  }

  // They have no data that could be read in Vapor
  it.skipIf(isVapor)('reads them with their props and content', async () => {
    const state = reactive<any>({ list: [
      { id: 'a', content: 'one', props: { disabled: true } },
      { id: 'b', content: 'two', props: { class: 'c', style: { color: 'red' } } },
    ] })
    mountChildren(state)
    await type('@')
    expect(getTexts()).toEqual(['one', 'two'])
    expect(getActive()).toEqual(['two'])
    expect(getItems()[1]!.classList).toContain('c')
    expect(getItems()[1]!.style.color).toBe('red')

    state.last = true
    await flush()
    expect(getTexts()).toEqual(['one', 'two', 'Last'])
    state.list = [{ id: 'a', content: 'uno' }]
    await flush()
    expect(getTexts()).toEqual(['uno', 'Last'])
    await type('@l')
    expect(getTexts()).toEqual(['Last'])
    await press('Enter')
    expect(getField().value).toBe('@last ')

    state.suffix = 'S'
    await flush()
    await type('@')
    expect(getTexts()).toEqual(['uno', 'Last'])
  })

  it.skipIf(isVapor)('prefers the prop, unless it is empty', async () => {
    const state = reactive<any>({ options, list: [{ id: 'a', content: 'one' }] })
    mountChildren(state)
    await type('@')
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
    state.options = []
    await flush()
    expect(getTexts()).toEqual(['one'])
  })

  it.skipIf(isVapor)('reads them in a template, with a slot of its own', async () => {
    const Host = {
      components: { Mentions, MentionsOption: Option },
      template: `<Mentions><MentionsOption v-for="id in ['a', 'b']" :key="id" :value="id" disabled>{{ id }}{{ id }}</MentionsOption></Mentions>`,
    }
    wrapper = mount(Host, { attachTo: document.body })
    await type('@')
    expect(getTexts()).toEqual(['aa', 'bb'])
    expect(getItems()[0]!.getAttribute('aria-disabled')).toBe('true')
  })

  it.skipIf(isVapor)('reads them while it is always open, also with another wrapper', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const suffix = shallowRef<string>()
    wrapper = mount(defineComponent(() => {
      useUnstableContextProvider({ open: shallowRef(true) })
      return () => (
        <Mentions value="@" suffix={suffix.value}>
          <Option value="a" disabled>A</Option>
          <Option value="b">B</Option>
        </Mentions>
      )
    }), { attachTo: document.body })
    await settle()
    expect(getTexts()).toEqual(['A', 'B'])
    expect(getActive()).toEqual(['B'])
    suffix.value = 'S'
    await settle()
    expect(getTexts()).toEqual(['A', 'B'])
    expect(getActive()).toEqual(['B'])
    expect(warn).not.toHaveBeenCalled()
  })

  it.runIf(isVapor)('warns about them in Vapor and takes the prop', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const state = reactive<any>({ list: [{ id: 'a', content: 'one' }] })
    mountChildren(state)
    expect(error.mock.calls.flat().join()).toContain('Children cannot be read as data in Vapor')
    await type('@')
    expect(getTexts()).toEqual(['none'])
    state.options = options
    await flush()
    expect(getTexts()).toEqual(['Light', 'Bamboo'])
  })
})

it('gives the list its role and keeps it out of the tab order of the items', async () => {
  render()
  await type('@')
  expect(getList().getAttribute('role')).toBe('menu')
  expect(getItems().map(item => item.getAttribute('role'))).toEqual(['menuitem', 'menuitem'])
  expect(getItems()[0]!.tabIndex).toBe(-1)
})
