import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, h, shallowRef } from 'vue'
import Cascader from '../src'
import { click, flush, getAddress, getCell, query, queryAll, texts } from './shared'

const Label = defineComponent({
  props: { text: String },
  setup: props => () => <b>{props.text}</b>,
})

let wrapper: any
async function mountCascader(props: Record<string, any> = {}) {
  wrapper = mount(Cascader as any, { attachTo: document.body, props: { options: getAddress(), open: true, ...props } })
  await flush()
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

const content = () => query('.vc-cascader-content')

describe('cascader custom content', () => {
  it('shows nodes as labels in the list and the selector', async () => {
    const onChange = vi.fn()
    const options = ['a', 'b'].map(key => ({
      value: key,
      label: <Label text={key} />,
      children: [{ value: `${key}1`, label: <i>{`${key}1`}</i> }, { value: `${key}2`, label: 2 }],
    }))
    await mountCascader({ options, onChange })
    for (const key of ['a', 'b', 'a']) {
      await click(getCell(key))
      expect(texts('.vc-cascader-menu-item-content b')).toEqual(['a', 'b'])
      await click(getCell(key, `${key}1`))
      expect(content().textContent).toBe(`${key} / ${key}1`)
      expect([...content().children].map(node => node.tagName).slice(0, 2)).toEqual(['B', 'I'])
      await click(getCell(key, `${key}2`))
      expect(content().textContent).toBe(`${key} / 2`)
    }
    expect(queryAll('.vc-cascader-menu-item').some(item => item.title)).toBe(false)
  })

  it('shows nodes in tags', async () => {
    await mountCascader({
      checkable: true,
      value: [['a', 'a1'], ['b']],
      options: ['a', 'b'].map(key => ({
        value: key,
        label: <Label text={key} />,
        children: [{ value: `${key}1`, label: <Label text={`${key}1`} /> }, { value: `${key}2`, label: `${key}2` }],
      })),
    })
    expect(texts('.vc-cascader-selection-item-content').sort()).toEqual(['a1', 'b'])
    await click(getCell('b').querySelector('.vc-cascader-checkbox')!)
    await wrapper.setProps({ value: [['a', 'a1'], ['a', 'a2']] })
    await flush()
    expect(texts('.vc-cascader-selection-item-content b')).toEqual(['a'])
  })

  it('has displayRender', async () => {
    const displayRender = vi.fn((labels: any[], options: any[]) => `${labels.join('-')} (${options.map(option => option?.value).join()})`)
    await mountCascader({ value: ['zj', 'ningbo'], displayRender })
    expect(content().textContent).toBe('Zhejiang-Ningbo (zj,ningbo)')
    expect(content().title).toBe('Zhejiang-Ningbo (zj,ningbo)')

    await wrapper.setProps({ displayRender: (labels: any[]) => labels.map(label => <Label key={label} text={label} />) })
    await flush()
    expect(texts('.vc-cascader-content b')).toEqual(['Zhejiang', 'Ningbo'])
    await wrapper.setProps({ value: ['bj', 'chaoyang'] })
    await flush()
    expect(texts('.vc-cascader-content b')).toEqual(['Beijing', 'Chaoyang'])
    await wrapper.setProps({ checkable: true, value: [['bj'], ['fj']] })
    await flush()
    expect(texts('.vc-cascader-selection-item-content b')).toEqual(['Beijing', 'Fujian'])
  })

  // The next render of a component vnode that was created for nothing, or is a clone of one,
  // throws if a template has collected it
  it('takes cloned components from every function', async () => {
    const wrap = (text: string) => cloneVNode(<Label text={text} />, { class: 'cloned' })
    const suffix = shallowRef('!')
    const onChange = vi.fn()
    wrapper = mount(() => (
      <Cascader
        open
        options={getAddress()}
        defaultValue={['bj', 'chaoyang']}
        onChange={onChange}
        displayRender={(labels: any[]) => wrap(labels.join('/') + suffix.value)}
        optionRender={(option: any) => wrap(option.label + suffix.value)}
        showSearch={{ render: (_: string, path: any[]) => wrap(path.at(-1).label + suffix.value) }}
        expandIcon={wrap('more')}
      />
    ), { attachTo: document.body })
    await flush()
    expect(content().textContent).toBe('Beijing/Chaoyang!')
    suffix.value = '?'
    await flush()
    expect(texts('.vc-cascader-content .cloned')).toEqual(['Beijing/Chaoyang?'])
    expect(texts('.vc-cascader-menu-item-content .cloned')).toEqual(['Fujian?', 'Zhejiang?', 'Beijing?', 'Chaoyang?'])
    expect(texts('.vc-cascader-menu-item-expand-icon .cloned')).toEqual(['more', 'more', 'more'])
    await click(getCell('zj'))
    await click(getCell('zj', 'ningbo'))
    expect(texts('.vc-cascader-content .cloned')).toEqual(['Zhejiang/Ningbo?'])
  })

  it('has optionRender, which can keep the state of a component', async () => {
    const setup = vi.fn()
    const Counter = defineComponent({
      props: { label: String },
      setup(props) {
        setup(props.label)
        const count = shallowRef(0)
        return () => <button type="button" onClick={() => count.value++}>{`${props.label} ${count.value}`}</button>
      },
    })
    await mountCascader({ checkable: true, optionRender: (option: any) => <Counter label={option.label} /> })
    await click(query('.vc-cascader-menu-item button'))
    expect(texts('.vc-cascader-menu-item button').slice(0, 3)).toEqual(['Fujian 1', 'Zhejiang 0', 'Beijing 0'])
    setup.mockClear()
    // Another active option, and another checked one
    await click(getCell('zj'))
    await click(getCell('bj').querySelector('.vc-cascader-checkbox')!)
    expect(texts('.vc-cascader-menu-item button').slice(0, 3)).toEqual(['Fujian 1', 'Zhejiang 0', 'Beijing 0'])
    expect(setup.mock.calls.flat().sort()).toEqual(['Hangzhou', 'Ningbo'])
  })

  it.each([
    ['text', 'x', 'x'],
    ['a number', 0, '0'],
    ['nothing', null, undefined],
    ['an empty text', '', undefined],
    ['a node', () => h('b', 'n'), 'n'],
  ])('has %s as the icons', async (_, icon: any, expected) => {
    const getIcon = () => typeof icon === 'function' ? icon() : icon
    await mountCascader({ expandIcon: getIcon(), loadingIcon: getIcon(), loadData: () => {}, options: [{ label: 'A', value: 'a', isLeaf: false }, ...getAddress()] })
    expect(texts('.vc-cascader-menu-item-expand-icon')).toEqual(expected === undefined ? [] : Array.from({ length: 4 }, () => expected))
    await click(getCell('a'))
    expect(texts('.vc-cascader-menu-item-loading-icon')).toEqual(expected === undefined ? [] : [expected])
    await wrapper.setProps({ expandIcon: undefined })
    await flush()
    expect(texts('.vc-cascader-menu-item-expand-icon')).toEqual(['>', '>', '>'])
  })
})
