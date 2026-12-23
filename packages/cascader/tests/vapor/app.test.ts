import createNode from '@v-c/util/dist/createNode'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { mountVapor } from '../../../../scripts/mount-vapor'
import {
  click,
  flush,
  getActivePaths,
  getAddress,
  getCell,
  getColumns,
  hover,
  press,
  query,
  queryAll,
  texts,
  type,
} from '../../__tests__/shared'
import Cascader, { Panel } from '../../src'
import Counter from './Counter.vue'
import Host from './Host.vue'

const mountCascader = (props: Record<string, any> = {}, slots?: any) => mountVapor(Cascader, { options: getAddress(), ...props }, slots)
const content = () => query('.vc-cascader-content').textContent
const isOpen = () => query('.vc-cascader').classList.contains('vc-cascader-open')

function element(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

// Whatever is mounted is unmounted after the test
function expectNothingLeft() {
  expect(document.querySelectorAll('.vc-cascader, .vc-cascader-dropdown, .raw')).toHaveLength(0)
}
beforeEach(expectNothingLeft)
afterEach(() => vi.restoreAllMocks())
afterAll(expectNothingLeft)

describe('cascader in a plain Vapor app', () => {
  it('opens, selects by mouse and keyboard, and closes', async () => {
    const onChange = vi.fn()
    const onPopupVisibleChange = vi.fn()
    const { state } = mountCascader({ onChange, onPopupVisibleChange, placeholder: 'pick' })
    await flush()
    expect(query('.vc-cascader-placeholder').textContent).toBe('pick')
    query('.vc-cascader').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flush()
    expect(isOpen()).toBe(true)
    await click(getCell('zj'))
    const cell = getCell('zj')
    await click(getCell('zj', 'ningbo'))
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'ningbo'])
    expect(content()).toBe('Zhejiang / Ningbo')
    expect(isOpen()).toBe(false)

    await press('Enter', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'Enter')
    expect(onChange.mock.calls[1][0]).toEqual(['zj', 'hangzhou', 'yuhang'])
    expect(onPopupVisibleChange.mock.calls).toEqual([[true], [false], [true], [false]])
    // Nothing was made again
    expect(getCell('zj')).toBe(cell)

    state.value = ['bj', 'chaoyang']
    await flush()
    expect(content()).toBe('Beijing / Chaoyang')
  })

  it('opens by hover, and searches', async () => {
    const onChange = vi.fn()
    mountCascader({ open: true, expandTrigger: 'hover', changeOnSelect: true, showSearch: true, onChange })
    await flush()
    await hover(getCell('zj'))
    await hover(getCell('zj', 'hangzhou'))
    expect(getColumns()).toHaveLength(3)
    await type('ning')
    expect(getColumns()).toEqual([['Zhejiang / Ningbo']])
    await press('ArrowDown', 'Enter')
    expect(onChange.mock.calls[0][0]).toEqual(['zj', 'ningbo'])
  })

  it('follows its state, and options that are changed in place', async () => {
    const { instance } = mountVapor(Host)
    await flush()
    const root = query('.vc-cascader')
    const tag = query('.vc-cascader-selection-item')
    expect(texts('.vc-cascader-selection-item-content')).toEqual(['Hangzhou'])
    await press('Enter')
    await click(getCell('zj'))
    const cell = getCell('zj', 'ningbo')
    await click(cell)
    expect(instance.value).toEqual([['zj']])
    expect(texts('.vc-cascader-selection-item-content')).toEqual(['Zhejiang'])
    expect(queryAll('.vc-cascader-checkbox-checked')).toHaveLength(3)

    instance.options[0].children.push({ value: 'wenzhou', label: 'Wenzhou' })
    instance.options[0].children[1].label = 'NINGBO'
    await flush()
    expect(getColumns()[1]).toEqual(['Hangzhou', 'NINGBO', 'Wenzhou'])
    expect(getCell('zj', 'ningbo')).toBe(cell)
    await click(getCell('zj', 'wenzhou'))
    expect(instance.value).toEqual([['zj', 'hangzhou'], ['zj', 'ningbo']])

    await click(getCell('fj'))
    expect(instance.loaded.map((option: any) => option.value)).toEqual(['fj'])
    expect(texts('.vc-cascader-menu-item-loading-icon')).toEqual(['loading'])
    instance.options[1].children = [{ value: 'xiamen', label: 'Xiamen' }]
    await flush()
    expect(texts('.vc-cascader-menu-item-loading-icon')).toEqual([])
    expect(getColumns()[1]).toEqual(['Xiamen'])

    query('.vc-cascader-clear').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await click(query('.vc-cascader-clear'))
    expect(instance.value).toEqual([])
    expect(query('.vc-cascader')).toBe(root)
    expect(root.contains(tag)).toBe(false)

    instance.cascader.focus()
    expect(document.activeElement).toBe(query('input'))
    expect(instance.cascader.nativeElement).toBe(root)
    instance.cascader.blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('has a trigger of its own in the slot', async () => {
    const { instance, host } = mountVapor(Host)
    const root = () => query('.raw')
    for (const kind of ['button', 'component', 'none', 'component', 'button']) {
      instance.trigger = kind
      await flush()
      if (kind === 'none') {
        expect(root()).toBe(null)
        expect(query('.vc-cascader')).toBeTruthy()
        continue
      }
      expect(host.children).toHaveLength(1)
      expect(host.firstElementChild).toBe(root())
      expect(root().dataset.from).toBe('cascader')
      expect(root().textContent!.trim()).toBe(instance.text)
      const node = root()
      instance.text += '!'
      await flush()
      expect(root()).toBe(node)
      expect(node.textContent!.trim()).toBe(instance.text)
      expect(instance.cascader.nativeElement).toBe(node)

      await click(node)
      expect(query('.triggered')).toBeTruthy()
      expect(getColumns()).toEqual([['Zhejiang', 'Fujian']])

      instance.cascader.focus()
      expect(document.activeElement).toBe(kind === 'button' ? node : node.firstElementChild)
      ;(document.activeElement as HTMLElement).blur()
    }
  })

  it('shows text, DOM nodes and components of render functions', async () => {
    const setup = vi.fn()
    const prefix = reactive({ text: '>' })
    const { state } = mountCascader({
      open: true,
      value: ['bj', 'chaoyang'],
      optionRender: (option: any) => createNode(Counter, () => ({ label: `${prefix.text}${option.label}`, onSetup: setup })),
      displayRender: (labels: string[]) => element('b', labels.join('-')),
      expandIcon: () => element('i', 'more'),
      showSearch: { render: (search: string, path: any[]) => [`${search}:`, element('u', path.at(-1).label)] },
    })
    await flush()
    const buttons = () => texts('.vc-cascader-menu-item-content button')
    expect(buttons()).toEqual(['>Fujian 0', '>Zhejiang 0', '>Beijing 0', '>Chaoyang 0'])
    expect(texts('.vc-cascader-content > b')).toEqual(['Beijing-Chaoyang'])
    expect(texts('.vc-cascader-menu-item-expand-icon i')).toEqual(['more', 'more', 'more'])

    // Another active option, and another value, leave the content alone
    await click(query('.vc-cascader-menu-item-content button'))
    setup.mockClear()
    await click(getCell('zj'))
    state.value = ['zj', 'ningbo']
    prefix.text = '!'
    await flush()
    expect(buttons()).toEqual(['!Fujian 1', '!Zhejiang 0', '!Beijing 0', '!Hangzhou 0', '!Ningbo 0'])
    expect(setup).toHaveBeenCalledTimes(2)
    expect(texts('.vc-cascader-content > b')).toEqual(['Zhejiang-Ningbo'])

    // Neither do closing, opening, and another list with the same options
    setup.mockClear()
    state.open = false
    await flush()
    state.open = true
    state.options = [...state.options]
    await flush()
    expect(buttons()[0]).toBe('!Fujian 1')
    expect(setup).toHaveBeenCalledTimes(0)

    state.optionRender = undefined
    await type('ning')
    expect(query('.vc-cascader-menu-item-content').innerHTML).toContain('ning:<u>Ningbo</u>')
  })

  it('creates a tag again only if its label changes', async () => {
    const setup = vi.fn()
    const displayRender = (labels: string[]) => createNode(Counter, () => ({ label: labels.pop(), onSetup: setup }))
    const options = reactive(getAddress())
    const { state } = mountCascader({ checkable: true, options, value: [['bj']], displayRender })
    await flush()
    const buttons = () => texts('.vc-cascader-selection-item-content button')
    await click(query('.vc-cascader-selection-item-content button'))
    expect(buttons()).toEqual(['Beijing 1'])

    state.value = [['bj'], ['zj', 'ningbo']]
    await flush()
    expect(buttons()).toEqual(['Beijing 1', 'Ningbo 0'])
    state.options = reactive([...options])
    await flush()
    expect(buttons()).toEqual(['Beijing 1', 'Ningbo 0'])

    state.options[1].children[1].label = 'New'
    await flush()
    expect(buttons()).toEqual(['Beijing 1', 'New 0'])
    state.displayRender = (labels: string[]) => element('b', labels.join())
    await flush()
    expect(texts('.vc-cascader-selection-item-content b')).toEqual(['Beijing', 'Zhejiang,New'])
  })

  it('shows labels and icons in several places at once', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { state } = mountCascader({
      open: true,
      checkable: element('i', 'c'),
      expandIcon: element('u', 'e'),
      value: [['a'], ['b', 'b1']],
      showCheckedStrategy: Cascader.SHOW_CHILD,
      options: [
        { value: 'a', label: element('b', 'A') },
        { value: 'b', label: () => element('b', 'B'), children: [{ value: 'b1', label: element('b', 'B1') }, { value: 'b2', label: 'B2' }] },
      ],
    })
    await flush()
    expect(texts('.vc-cascader-selection-item-content b')).toEqual(['A', 'B1'])
    expect(texts('.vc-cascader-menu-item-content b')).toEqual(['A', 'B'])
    await click(getCell('b'))
    expect(texts('.vc-cascader-checkbox i')).toEqual(['c', 'c', 'c', 'c'])
    expect(texts('.vc-cascader-menu-item-expand-icon u')).toEqual(['e'])
    expect(error.mock.calls.join()).toContain('can be in one place only')

    state.checkable = false
    state.value = ['b', 'b1']
    state.expandIcon = undefined
    await flush()
    expect(content()).toBe('B / B1')
    expect(texts('.vc-cascader-menu-item-content b')).toEqual(['A', 'B', 'B1'])
    state.value = ['a']
    await flush()
    expect(content()).toBe('A')
  })

  it('renders a panel, with updates and empty content', async () => {
    const onChange = vi.fn()
    const { state, host } = mountVapor(Panel, { 'options': getAddress(), onChange, 'data-a': 1, 'class': 'own' })
    await flush()
    expect(host.firstElementChild!.outerHTML).toMatch(/^<div class="vc-cascader-panel own" data-a="1">/)
    await click(getCell('bj'))
    await click(getCell('bj', 'chaoyang'))
    expect(onChange.mock.calls[0][0]).toEqual(['bj', 'chaoyang'])
    expect(getActivePaths()).toEqual(['bj', 'bj/chaoyang'])
    state.options = []
    state.notFoundContent = () => element('b', 'nothing')
    await flush()
    expect(host.textContent).toBe('nothing')
    expect(query('.vc-cascader-panel-empty > b')).toBeTruthy()
    state.options = getAddress()
    state.disabled = true
    await flush()
    expect(getColumns()).toHaveLength(2)
    expect(queryAll('.vc-cascader-menu-item-disabled')).toHaveLength(4)
  })

  it('is empty without options', async () => {
    const { state } = mountCascader({ open: true, value: ['bj', 'chaoyang'], checkable: false })
    await flush()
    expect(queryAll('.vc-cascader-dropdown')).toHaveLength(1)
    state.options = []
    await flush()
    expect(texts('.vc-cascader-menu-item-content')).toEqual(['Not Found'])
  })
})
