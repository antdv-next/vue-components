import { describe, expect, it } from 'vitest'
import Cascader, { Panel, SHOW_CHILD, SHOW_PARENT } from '../src'

const getProps = (component: any): Record<string, any> => component.props

/** Vue turns a boolean prop into `false` if it is not passed, unless it has a default */
function getBooleans(component: any) {
  return Object.entries(getProps(component)).filter(([, { type }]) => [type].flat().includes(Boolean))
}

describe('cascader props', () => {
  it('has its statics', () => {
    expect([Cascader.Panel, Cascader.SHOW_CHILD, Cascader.SHOW_PARENT]).toEqual([Panel, SHOW_CHILD, SHOW_PARENT])
  })

  it('tells what is not passed', () => {
    const { popupMatchSelectWidth, expandIcon, prefixCls, showCheckedStrategy } = getProps(Cascader)
    expect([popupMatchSelectWidth, expandIcon, prefixCls, showCheckedStrategy].map(prop => prop.default))
      .toEqual([false, '>', 'vc-cascader', SHOW_PARENT])

    for (const [component, count] of [[Cascader, 22], [Panel, 8]] as const) {
      const booleans = getBooleans(component).filter(([name]) => component !== Cascader || !['popupMatchSelectWidth', 'expandIcon'].includes(name))
      expect(booleans.filter(([, prop]) => !('default' in prop) || prop.default !== undefined).map(([name]) => name)).toEqual([])
      expect(booleans).toHaveLength(count)
    }
  })
})
