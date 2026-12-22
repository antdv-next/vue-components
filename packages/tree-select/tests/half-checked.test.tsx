import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import TreeSelect from '../src'

async function flush() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

function selectNode(index: number) {
  const nodes = document.body.querySelectorAll('.vc-tree-select-tree-node-content-wrapper')
  ;(nodes[index] as HTMLElement).click()
}

const treeData = [
  { value: 'half', title: 'Half Check' },
  { value: 'full', title: 'Full Check' },
]

const full = { value: 'full', label: 'Full Check', halfChecked: undefined, disabled: undefined }
const half = { value: 'half', label: 'Half Check', halfChecked: true, disabled: undefined }

async function mountSelect(props: Record<string, any>) {
  const wrapper = mount(TreeSelect as any, { props: { open: true, treeData, ...props }, attachTo: document.body })
  await flush()
  return wrapper
}

describe('treeSelect half checked values', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  // Same case as in rc-tree-select
  it('passes them to `onChange` with `treeCheckStrictly`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({
      treeCheckable: true,
      treeCheckStrictly: true,
      value: [{ value: 'half', halfChecked: true }],
      onChange,
    })
    selectNode(1)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]![0]).toEqual([full, half])
    wrapper.unmount()
  })

  it('keeps them through the following changes until they are checked', async () => {
    const value = ref<any[]>([{ value: 'half', halfChecked: true }])
    const wrapper = mount(defineComponent({
      setup: () => () => (
        <TreeSelect
          open
          treeCheckable
          treeCheckStrictly
          treeData={treeData}
          value={value.value}
          onChange={(next: any[]) => {
            value.value = next
          }}
        />
      ),
    }), { attachTo: document.body })
    await flush()

    selectNode(1)
    await flush()
    expect(value.value).toEqual([full, half])

    selectNode(1)
    await flush()
    expect(value.value).toEqual([half])

    selectNode(0)
    await flush()
    expect(value.value).toEqual([{ ...half, halfChecked: undefined }])
    wrapper.unmount()
  })

  it('passes the previous value as `preValue`', async () => {
    const onChange = vi.fn()
    const wrapper = await mountSelect({ multiple: true, defaultValue: ['half'], onChange })
    selectNode(1)
    expect(onChange.mock.calls[0]![0]).toEqual(['half', 'full'])
    expect(onChange.mock.calls[0]![2].preValue).toEqual([{ value: 'half' }])
    wrapper.unmount()
  })
})
