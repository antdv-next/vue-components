import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'
import Cascader from '../src'
import { isVapor } from './shared'

const SPLIT = '__VC_CASCADER_SPLIT__'

function getOptions(...sizes: number[]): any[] {
  const [size, ...rest] = sizes
  return Array.from({ length: size }, (_, index) => ({
    value: index,
    label: `Option ${sizes.length}-${index}`,
    children: rest.length ? getOptions(...rest) : undefined,
  }))
}

function getCell(...path: number[]) {
  return document.body.querySelector<HTMLElement>(`[data-path-key="${path.join(SPLIT)}"]`)!
}

async function hover(...path: number[]) {
  getCell(...path).dispatchEvent(new MouseEvent('mouseenter'))
  await nextTick()
  await nextTick()
}

function getActivePaths() {
  return Array.from(document.body.querySelectorAll('.vc-cascader-menu-item-active'))
    .map(item => item.getAttribute('data-path-key')!.split(SPLIT).map(Number))
}

describe('cascader column update', () => {
  const scrollTo = HTMLElement.prototype.scrollTo

  beforeEach(() => {
    HTMLElement.prototype.scrollTo = vi.fn()
  })

  afterEach(() => {
    HTMLElement.prototype.scrollTo = scrollTo
    document.body.innerHTML = ''
  })

  it('only renders the columns behind the changed path', async () => {
    const optionRender = vi.fn((option: any) => option.label)
    const wrapper = mount(Cascader, {
      attachTo: document.body,
      props: { open: true, expandTrigger: 'hover', options: getOptions(5, 4, 3), optionRender } as any,
    })
    await nextTick()

    await hover(0)
    await hover(0, 1)
    await hover(0, 1, 0)
    expect(getActivePaths()).toEqual([[0], [0, 1]])

    // Another leaf: the path stays
    optionRender.mockClear()
    await hover(0, 1, 2)
    expect(optionRender).toHaveBeenCalledTimes(0)
    expect(getActivePaths()).toEqual([[0], [0, 1]])

    // Column 1 has a new active item and column 2 new options. The active item only
    // changes classes, for which Vapor does not make the content again.
    await hover(0, 2)
    expect(optionRender).toHaveBeenCalledTimes(isVapor ? 3 : 4 + 3)
    expect(getActivePaths()).toEqual([[0], [0, 2]])

    // Same options length but another path
    optionRender.mockClear()
    await hover(1)
    expect(optionRender).toHaveBeenCalledTimes(isVapor ? 4 : 5 + 4)
    expect(getCell(1, 0)).toBeTruthy()
    expect(getCell(0, 0)).toBeFalsy()
    wrapper.unmount()
  })

  it('selects by the current path after moving around', async () => {
    const onChange = vi.fn()
    const wrapper = mount(Cascader, {
      attachTo: document.body,
      props: { open: true, options: getOptions(3, 3, 3), onChange } as any,
    })
    await nextTick()

    for (const path of [[0], [0, 1], [2], [2, 1], [2, 1, 0]]) {
      getCell(...path).click()
      await nextTick()
    }
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toEqual([2, 1, 0])
    wrapper.unmount()
  })

  it('refreshes every column for plain options changed in place', async () => {
    const options = shallowRef(getOptions(2, 2, 2))
    const open = shallowRef(true)
    const wrapper = mount(() => (
      <Cascader open={open.value} options={options.value} defaultValue={[0, 0, 0]} />
    ), { attachTo: document.body })
    await nextTick()
    expect(getCell(0, 0, 1).textContent).toBe('Option 1-1')

    // New root list
    options.value[0].children[0].children[1].label = 'With a new list'
    options.value = [...options.value]
    await nextTick()
    await nextTick()
    expect(getCell(0, 0, 1).textContent).toBe('With a new list')

    // Reopen
    open.value = false
    await nextTick()
    options.value[0].children[0].children[1].label = 'Reopened'
    open.value = true
    await nextTick()
    await nextTick()
    expect(getCell(0, 0, 1).textContent).toBe('Reopened')
    wrapper.unmount()
  })
})
