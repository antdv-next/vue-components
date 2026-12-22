import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Switch from '../../src'

function mountSwitch(props: Record<string, any>) {
  const { host, ...rest } = mountVapor(Switch, props)
  const query = (name: string) => host.querySelector(`.vc-switch-inner-${name}`)!
  return { ...rest, button: host.querySelector('button')!, checked: query('checked'), unchecked: query('unchecked') }
}

describe('switch in a plain Vapor app', () => {
  it('toggles when uncontrolled', async () => {
    const onChange = vi.fn()
    const { button, instance } = mountSwitch({ defaultChecked: true, onChange })
    expect(button.getAttribute('aria-checked')).toBe('true')

    button.click()
    await nextTick()
    expect(button.getAttribute('aria-checked')).toBe('false')
    expect(button.className).toBe('vc-switch')
    expect(onChange).toHaveBeenCalledWith(false, expect.anything())
    expect(instance.btnRef).toBe(button)
  })

  it('stays with a controlled value and follows it', async () => {
    const { button, state } = mountSwitch({ checked: false })
    button.click()
    await nextTick()
    expect(button.getAttribute('aria-checked')).toBe('false')

    state.checked = true
    await nextTick()
    expect(button.className).toBe('vc-switch vc-switch-checked')

    state.checked = undefined
    await nextTick()
    expect(button.className).toBe('vc-switch')
  })

  it('renders text, DOM nodes and functions passed as content', async () => {
    const node = document.createElement('b')
    const { button, checked, unchecked, state } = mountSwitch({
      checkedChildren: 'on',
      unCheckedChildren: node,
      loadingIcon: () => 'loading',
    })
    expect(checked.textContent).toBe('on')
    expect(unchecked.firstElementChild).toBe(node)
    expect(button.firstChild!.textContent).toBe('loading')

    const other = document.createElement('i')
    Object.assign(state, { checkedChildren: other, unCheckedChildren: ['a', 0, false], loadingIcon: undefined })
    await nextTick()
    expect(checked.firstElementChild).toBe(other)
    expect(unchecked.textContent).toBe('a0')
    expect(button.textContent).toBe('a0')
  })

  it('removes and changes attributes after mount', async () => {
    const { button, state } = mountSwitch({ 'data-a': '1', 'title': 'one', 'class': 'x' })
    Object.assign(state, { 'data-a': undefined, 'title': 'two', 'class': 'y' })
    await nextTick()
    expect(button.hasAttribute('data-a')).toBe(false)
    expect(button.title).toBe('two')
    expect(button.className).toBe('y vc-switch')
  })
})
