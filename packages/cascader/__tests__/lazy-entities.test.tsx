import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive } from 'vue'
import Cascader from '../src'

const parse = vi.hoisted(() => vi.fn())

vi.mock('@v-c/tree/dist/utils/dataUtil.js', async (importOriginal) => {
  const tree = await importOriginal<typeof import('@v-c/tree/dist/utils/dataUtil.js')>()
  parse.mockImplementation(tree.convertDataToEntities)
  return { ...tree, convertDataToEntities: parse }
})

function getOptions() {
  return [
    {
      label: 'Zhejiang',
      value: 'zj',
      children: [{ label: 'Hangzhou', value: 'hz' }, { label: 'Ningbo', value: 'nb' }],
    },
    { label: 'Jiangsu', value: 'js', children: [{ label: 'Nanjing', value: 'nj' }] },
  ]
}

function clickCell(pathKey: string) {
  document.body.querySelector<HTMLElement>(`[data-path-key="${pathKey}"]`)!.click()
  return nextTick()
}

describe('cascader lazy entities', () => {
  beforeEach(() => {
    parse.mockClear()
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('does not parse the options in single mode', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Cascader, {
      attachTo: document.body,
      props: { options: getOptions(), value: ['zj', 'hz'], open: true, onChange },
    })
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Zhejiang / Hangzhou')

    await nextTick()
    await clickCell('js')
    await clickCell('js__VC_CASCADER_SPLIT__nj')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toEqual(['js', 'nj'])

    await wrapper.setProps({ value: ['js', 'nj'] })
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Jiangsu / Nanjing')
    await wrapper.setProps({ value: ['js', 'gone'] })
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Jiangsu / gone')

    expect(parse).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('does not parse the options in multiple mode until a value needs it', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Cascader, {
      attachTo: document.body,
      props: { options: getOptions(), checkable: true, open: true, onChange },
    })
    await nextTick()
    expect(parse).not.toHaveBeenCalled()

    document.body.querySelector<HTMLElement>('[data-path-key="zj"] .vc-cascader-checkbox')!.click()
    await nextTick()
    expect(onChange.mock.calls[0][0]).toEqual([['zj']])
    expect(document.body.querySelectorAll('.vc-cascader-checkbox-checked')).toHaveLength(1)
    expect(parse).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('shows a single value of options changed in place', async () => {
    const options = reactive<any[]>(getOptions())
    const wrapper = mount(Cascader, { props: { options, value: ['js', 'sz'] } })
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Jiangsu / sz')

    options[1].children.push({ label: 'Suzhou', value: 'sz' })
    await nextTick()
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Jiangsu / Suzhou')
    wrapper.unmount()
  })

  it('keeps merging a list of paths given to single mode', () => {
    const wrapper = mount(Cascader, {
      props: { options: getOptions(), value: [['zj', 'hz'], ['zj']] as any },
    })
    expect(wrapper.find('.vc-cascader-content').text()).toBe('Zhejiang')
    wrapper.unmount()
  })
})
