import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import Upload from '../../src'
import Root from '../Root.vue'
import Host from './Host.vue'

const inputOf = (host: HTMLElement) => host.querySelector<HTMLInputElement>('input[type="file"]')!

function selectFiles(host: HTMLElement, ...names: string[]) {
  Object.defineProperty(inputOf(host), 'files', { value: names.map(name => new File(['x'], name)) })
  inputOf(host).dispatchEvent(new Event('change', { bubbles: true }))
}

describe('upload in a plain Vapor app', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders and follows its state in place', async () => {
    const { host, state } = mountVapor(Upload, { 'class': 'cls', 'accept': '.png', 'data-a': '1', 'foreign': 'x' })
    const root = host.firstElementChild as HTMLElement
    const input = inputOf(host)
    expect(root.tagName).toBe('SPAN')
    expect(root.className).toBe('vc-upload cls')
    expect(root.getAttribute('role')).toBe('button')
    expect(root.getAttribute('foreign')).toBe('x')
    expect(input.dataset.a).toBe('1')
    expect(input.accept).toBe('.png')
    expect(input.style.display).toBe('none')

    Object.assign(state, { class: 'other', disabled: true, multiple: true, directory: true, openFileDialogOnClick: false, accept: { format: 'image/*' } })
    delete state['data-a']
    await nextTick()
    expect(host.firstElementChild).toBe(root)
    expect(inputOf(host)).toBe(input)
    expect(root.className).toBe('vc-upload vc-upload-disabled other')
    expect(root.hasAttribute('role')).toBe(false)
    expect(root.hasAttribute('data-a')).toBe(false)
    expect(input.hasAttribute('data-a')).toBe(false)
    expect(input).toMatchObject({ disabled: true, multiple: true, accept: 'image/*' })
    expect(input.hasAttribute('webkitdirectory')).toBe(true)

    state.component = Root
    await nextTick()
    expect(host.firstElementChild!.tagName).toBe('SECTION')
    expect(host.firstElementChild!.contains(inputOf(host))).toBe(true)
  })

  it('opens the dialog once by mouse and by keyboard', () => {
    const onClick = vi.fn()
    const { host } = mountVapor(Upload, { onClick })
    const root = host.firstElementChild as HTMLElement
    const click = vi.spyOn(inputOf(host), 'click')
    root.click()
    expect(click).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(click).toHaveBeenCalledTimes(2)
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('uploads through a slot, a ref and listeners, and aborts when unmounted', async () => {
    const abort = vi.fn()
    const files: any[] = []
    let upload: any
    const { host, state } = mountVapor(Host, {
      show: true,
      text: 'one',
      onRef: (instance: any) => upload = instance ?? upload,
      customRequest: ({ file }: any) => {
        files.push(file)
        return { abort: () => abort(file.name) }
      },
    })
    const root = host.querySelector('.vc-upload.host')!
    expect(root.querySelector('input + b')!.textContent).toBe('one')
    root.dispatchEvent(new MouseEvent('mouseenter'))
    state.text = 'two'
    await nextTick()
    expect(root.textContent).toBe('two1')

    const input = inputOf(host)
    selectFiles(host, 'a', 'b')
    await vi.waitFor(() => expect(files).toHaveLength(2))
    expect(inputOf(host)).not.toBe(input)
    expect(root.firstElementChild).toBe(inputOf(host))
    selectFiles(host, 'c')
    await vi.waitFor(() => expect(files).toHaveLength(3))

    upload.abort(files[0])
    expect(abort.mock.calls).toEqual([['a']])
    upload.retry(files[0])
    await vi.waitFor(() => expect(files).toHaveLength(4))
    state.show = false
    await nextTick()
    expect(host.querySelector('*')).toBeNull()
    expect(abort.mock.calls.flat().sort()).toEqual(['a', 'a', 'b', 'c'])
  })
})
