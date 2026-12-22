import type { CheckboxChangeEvent } from '../../src'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Checkbox from '../../src'

function mountCheckbox(props: Record<string, any>) {
  const { host, ...rest } = mountVapor(Checkbox, props)
  return { ...rest, root: host.querySelector('span')!, input: host.querySelector('input')! }
}

describe('checkbox in a plain Vapor app', () => {
  it('toggles when uncontrolled', async () => {
    const { root, input } = mountCheckbox({ defaultChecked: true })
    expect(input.checked).toBe(true)

    input.click()
    await nextTick()
    expect(input.checked).toBe(false)
    expect(root.className).toBe('vc-checkbox')
  })

  it('restores a controlled value and follows later updates', async () => {
    const onChange = vi.fn()
    const { state, root, input } = mountCheckbox({ checked: false, onChange })

    input.click()
    await nextTick()
    expect(onChange.mock.calls[0][0].target.checked).toBe(true)
    expect(input.checked).toBe(false)

    state.checked = true
    await nextTick()
    expect(input.checked).toBe(true)
    expect(root.className).toBe('vc-checkbox vc-checkbox-checked')
  })

  it('updates props and attrs in place', async () => {
    const { state, root, input } = mountCheckbox({ 'prefixCls': 'a', 'class': 'x', 'style': { color: 'red' }, 'name': 'one', 'disabled': false, 'data-id': '1' })

    Object.assign(state, { 'prefixCls': 'b', 'class': 'y', 'style': { color: 'blue' }, 'name': 'two', 'disabled': true, 'data-id': '2' })
    await nextTick()
    expect(root.className).toBe('b y b-disabled')
    expect(root.style.color).toBe('blue')
    expect(input.className).toBe('b-input')
    expect(input.name).toBe('two')
    expect(input.disabled).toBe(true)
    expect(input.dataset.id).toBe('2')
  })

  it('exposes its elements', () => {
    const { instance, root, input } = mountCheckbox({})
    expect(instance.input).toBe(input)
    expect(instance.nativeElement).toBe(root)
    instance.focus()
    expect(document.activeElement).toBe(input)
  })

  it('reports attrs and props in the change event', () => {
    let event: CheckboxChangeEvent
    const { input } = mountCheckbox({ 'value': 'v', 'data-id': '1', 'onChange': (e: CheckboxChangeEvent) => (event = e) })

    input.click()
    expect(event!.target).toMatchObject({ 'value': 'v', 'data-id': '1', 'checked': true })
    expect(event!.nativeEvent.target).toBe(input)
  })
})
