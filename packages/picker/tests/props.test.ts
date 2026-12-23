import { describe, expect, it } from 'vitest'
import { Picker, PickerPanel, RangePicker } from '../src'
import PanelBody from '../src/PickerPanel/PanelBody.vue'
import panels from '../src/PickerPanel/panels'
import TimePanelBody from '../src/PickerPanel/TimePanel/TimePanelBody/index.vue'
import { pickerPanelProps, pickerProps, rangePickerProps } from './runtimeProps'

/** Only an explicit `undefined` keeps Vue from casting a missing Boolean to `false` */
function castsMissing(prop: any) {
  return !!prop && (prop.default !== undefined || ([prop.type].flat().includes(Boolean) && !('default' in prop)))
}

describe('runtime props', () => {
  it.each<[string, any, string[], string[]]>([
    ['PickerPanel', PickerPanel, pickerPanelProps, []],
    ['SinglePicker', Picker, pickerProps, ['generateConfig', 'locale']],
    ['RangePicker', RangePicker, rangePickerProps, ['generateConfig', 'locale']],
  ])('declares the ones of %s, and tells when one is not given', (name, component, keys, required) => {
    expect(component.name ?? component.__name).toBe(name)
    expect(component.inheritAttrs).toBe(false)
    expect(component.emits).toBeUndefined()
    expect(Object.keys(component.props).sort()).toEqual(keys)

    expect(keys.filter(key => component.props[key]?.required)).toEqual(required)
    expect(keys.filter(key => castsMissing(component.props[key]))).toEqual([])
  })

  it('tells when one of a panel is not given', () => {
    const components: any[] = [...Object.values(panels), PanelBody, TimePanelBody]
    expect(components.flatMap(({ name, props }) =>
      Object.keys(props).filter(key => castsMissing(props[key])).map(key => `${name}.${key}`))).toEqual([])
  })
})
