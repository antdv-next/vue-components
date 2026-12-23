import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { camelize, nextTick } from 'vue'
import TreeSelect from '../src'

const received = vi.hoisted(() => ({ props: {} as Record<string, any> }))

vi.mock('@v-c/select', async (importOriginal) => {
  const { defineComponent } = await import('vue')
  return {
    ...await importOriginal<any>(),
    BaseSelect: defineComponent({
      inheritAttrs: false,
      setup: (_, { attrs }) => () => {
        received.props = Object.fromEntries(Object.entries(attrs).map(([key, value]) => [camelize(key), value]))
        return null
      },
    }),
  }
})

/** What TreeSelect sets by itself */
const OWN_PROPS = [
  ...['id', 'prefixCls', 'omitDomProps', 'mode', 'classNames', 'styles', 'maxCount', 'popupMatchSelectWidth'],
  ...['displayValues', 'onDisplayValuesChange', 'activeValue', 'activeDescendantId', 'onActiveValueChange'],
  ...['showSearch', 'searchValue', 'autoClearSearchValue', 'onSearch', 'onSearchSplit'],
  ...['OptionList', 'emptyOptions', 'onPopupVisibleChange', 'onPopupScroll'],
]

async function getForwardedProps() {
  const { BaseSelect } = await vi.importActual<any>('@v-c/select')
  return Object.keys(BaseSelect.props).filter(key => !OWN_PROPS.includes(key))
}

it('passes every prop of BaseSelect on, and only those that are set', async () => {
  const keys = await getForwardedProps()
  expect(keys.length).toBeGreaterThan(45)
  const wrapper = mount(TreeSelect as any)
  expect(keys.filter(key => key in received.props)).toEqual([])

  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const values = Object.fromEntries(keys.map(key => [key, key.startsWith('on') ? () => key : { key }]))
  await wrapper.setProps(values)
  await nextTick()
  expect(Object.fromEntries(keys.map(key => [key, received.props[key]]))).toEqual(values)

  // Also those that it does not know
  await wrapper.setProps({ 'data-x': 1 })
  await nextTick()
  expect(received.props.dataX).toBe(1)
  warn.mockRestore()
  wrapper.unmount()
})

it('declares every prop of BaseSelect, and tells a boolean that is not set from `false`', async () => {
  const { props } = TreeSelect as any
  expect((await getForwardedProps()).filter(key => !(key in props))).toEqual([])
  const isBoolean = ({ type }: any) => [type].flat().includes(Boolean)
  const unset = Object.keys(props).filter(key => isBoolean(props[key]) && !('default' in props[key]))
  expect(unset).toEqual([])
  expect(props.multiple.default).toBe(undefined)
})
