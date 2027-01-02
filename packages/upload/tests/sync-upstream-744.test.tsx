import type { AjaxUploaderExpose } from '../src/interface'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import Upload from '../src/Upload'

// react-component/upload#744
describe('openFileDialog', () => {
  it('opens the picker once per wrapper click or Enter press and forwards the event', async () => {
    const onClick = vi.fn()
    const wrapper = mount(() => <Upload onClick={onClick} />)
    const click = vi.spyOn(wrapper.find('input').element, 'click').mockImplementation(() => {})

    await wrapper.find('span').trigger('click')
    expect(click).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0][0].type).toBe('click')

    await wrapper.find('span').trigger('keydown', { key: 'Enter' })
    expect(click).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenCalledTimes(2)
    expect(onClick.mock.calls[1][0].type).toBe('keydown')
  })

  it('opens the current input from an external button without a wrapper click', async () => {
    const upload = ref<AjaxUploaderExpose>()
    const onClick = vi.fn()
    const wrapper = mount(() => (
      <div>
        <Upload
          ref={upload}
          openFileDialogOnClick={false}
          onClick={onClick}
          beforeUpload={() => false}
        />
        <button type="button" onClick={() => upload.value!.openFileDialog()}>Browse</button>
      </div>
    ))

    const input = wrapper.find('input').element
    const open = vi.spyOn(input, 'click').mockImplementation(() => {})
    await wrapper.find('span').trigger('click')
    expect(open).not.toHaveBeenCalled()
    await wrapper.find('button').trigger('click')
    expect(open).toHaveBeenCalledTimes(1)
    expect(onClick).not.toHaveBeenCalled()

    // Choosing files replaces the input
    Object.defineProperty(input, 'files', { value: [new File(['a'], 'a.txt')] })
    await wrapper.find('input').trigger('change')
    await nextTick()
    const replacement = wrapper.find('input').element
    expect(replacement).not.toBe(input)
    const reopened = vi.spyOn(replacement, 'click').mockImplementation(() => {})
    await wrapper.find('button').trigger('click')
    expect(reopened).toHaveBeenCalledTimes(1)
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('does not open a disabled or unmounted uploader', () => {
    const wrapper = mount(Upload, { props: { disabled: true } })
    const upload = wrapper.vm as unknown as AjaxUploaderExpose
    const click = vi.spyOn(wrapper.find('input').element, 'click')
    upload.openFileDialog()
    expect(click).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(() => upload.openFileDialog()).not.toThrow()
  })
})
