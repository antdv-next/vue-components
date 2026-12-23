import type { UploadProps } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, ref } from 'vue'
import Upload from '../src'
import Root from './Root.vue'

/** The state is reactive, so that one source works in both modes. */
function mountUpload(initial: Partial<UploadProps> & Record<string, any> = {}, slot: any = () => 'upload') {
  const state = reactive<Record<string, any>>({ action: '/test', ...initial })
  const upload = ref()
  const wrapper = mount(() => (
    <main>
      <Upload ref={upload} {...state as any}>{{ default: slot }}</Upload>
    </main>
  ), { attachTo: document.body })
  const input = () => wrapper.find<HTMLInputElement>('input[type="file"]').element
  return {
    state,
    wrapper,
    upload,
    input,
    root: () => wrapper.element.firstElementChild as HTMLElement,
    spyClick: () => vi.spyOn(input(), 'click').mockImplementation(() => {}),
  }
}

function selectFiles(input: HTMLInputElement, ...names: string[]) {
  Object.defineProperty(input, 'files', { value: names.map(name => new File(['x'], name)), configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
}

const press = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))

describe('upload behavior', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  describe('root', () => {
    it('has its classes and style, and takes attributes', async () => {
      const { root, state, input } = mountUpload({
        'className': 'cls',
        'class': 'attr',
        'style': { color: 'red' },
        'data-a': '1',
        'aria-label': 'label',
        'foreign': 'x',
        'capture': 'user',
      })
      expect(root().tagName).toBe('SPAN')
      expect(root().className).toBe('vc-upload cls attr')
      expect(root().style.color).toBe('red')
      expect(root().getAttribute('foreign')).toBe('x')
      expect(root().dataset.a).toBe('1')
      expect(input().getAttribute('foreign')).toBeNull()
      expect(input().dataset.a).toBe('1')
      expect(input().getAttribute('aria-label')).toBe('label')
      expect(input().getAttribute('capture')).toBe('user')

      Object.assign(state, { 'className': undefined, 'class': 'other', 'data-a': '2', 'style': { color: 'blue' }, 'disabled': true, 'prefixCls': 'my' })
      delete state['aria-label']
      delete state.capture
      await nextTick()
      expect(root().className).toBe('my my-disabled other')
      expect(root().style.color).toBe('blue')
      expect(root().dataset.a).toBe('2')
      expect(input().dataset.a).toBe('2')
      expect(input().hasAttribute('aria-label')).toBe(false)
      expect(input().hasAttribute('capture')).toBe(false)
    })

    it('drops all its attributes at once', async () => {
      const onKeyup = vi.fn()
      const { root, state, input } = mountUpload({ 'class': 'attr', 'data-a': '1', 'foreign': 'x', onKeyup })
      for (const key of ['class', 'data-a', 'foreign', 'onKeyup'])
        delete state[key]
      await nextTick()
      expect(root().className).toBe('vc-upload')
      expect(root().hasAttribute('foreign')).toBe(false)
      expect(root().hasAttribute('data-a')).toBe(false)
      expect(input().hasAttribute('data-a')).toBe(false)
      root().dispatchEvent(new KeyboardEvent('keyup'))
      expect(onKeyup).not.toHaveBeenCalled()
    })

    it('can have another role', async () => {
      const { root, state } = mountUpload({ role: 'link' })
      expect(root().getAttribute('role')).toBe('link')
      delete state.role
      await nextTick()
      expect(root().getAttribute('role')).toBe('button')
    })

    it('is another element or component', async () => {
      const { root, state, input } = mountUpload({ component: 'div' })
      expect(root().tagName).toBe('DIV')
      expect(root().textContent).toBe('upload')
      state.component = Root
      await nextTick()
      expect(root().tagName).toBe('SECTION')
      expect(root().className).toBe('vc-upload')
      expect(root().contains(input())).toBe(true)
      expect(root().textContent).toBe('upload')
      const click = vi.spyOn(input(), 'click').mockImplementation(() => {})
      root().click()
      expect(click).toHaveBeenCalledTimes(1)
    })
  })

  describe('input', () => {
    it('follows its props', async () => {
      const { input, state } = mountUpload({ id: 'a', name: 'n', accept: '.png', multiple: true, disabled: true })
      expect(input()).toMatchObject({ id: 'a', name: 'n', accept: '.png', multiple: true, disabled: true })
      expect(input().hasAttribute('directory')).toBe(false)
      Object.assign(state, { id: 'b', name: undefined, accept: { format: 'image/*' }, multiple: false, disabled: false, directory: true, classNames: { input: 'cls' }, styles: { input: { display: 'block' } } })
      await nextTick()
      expect(input()).toMatchObject({ id: 'b', name: 'file', accept: 'image/*', multiple: false, disabled: false, className: 'cls' })
      expect(input().getAttribute('directory')).toBe('directory')
      expect(input().hasAttribute('webkitdirectory')).toBe(true)
      expect(input().style.display).toBe('block')
      state.directory = false
      await nextTick()
      expect(input().hasAttribute('directory')).toBe(false)
    })

    it('is a new one after each selection, so that the same file can be selected again', async () => {
      const customRequest = vi.fn()
      const onStart = vi.fn()
      const { input, spyClick, root } = mountUpload({ customRequest, onStart })
      const first = input()
      selectFiles(first, 'a.png')
      await vi.waitFor(() => expect(customRequest).toHaveBeenCalledTimes(1))
      expect(input()).not.toBe(first)
      const click = spyClick()
      root().click()
      expect(click).toHaveBeenCalledTimes(1)
      selectFiles(input(), 'a.png')
      await vi.waitFor(() => expect(customRequest).toHaveBeenCalledTimes(2))
      expect(onStart.mock.calls.map(([file]) => file.name)).toEqual(['a.png', 'a.png'])
    })
  })

  describe('file dialog', () => {
    it('opens on click', async () => {
      const onClick = vi.fn()
      const { root, state, spyClick } = mountUpload({ onClick })
      const click = spyClick()
      root().click()
      expect(click).toHaveBeenCalledTimes(1)
      expect(onClick).toHaveBeenCalledTimes(1)
      state.openFileDialogOnClick = false
      await nextTick()
      root().click()
      state.openFileDialogOnClick = true
      state.disabled = true
      await nextTick()
      root().click()
      expect(click).toHaveBeenCalledTimes(1)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('does not open again for the click on the input itself', () => {
      const onClick = vi.fn()
      const { input, root } = mountUpload({ onClick })
      const click = vi.spyOn(input(), 'click')
      root().click()
      expect(click).toHaveBeenCalledTimes(1)
      expect(onClick).toHaveBeenCalledTimes(1)
    })

    it('takes the focus from a button inside', () => {
      const { root, wrapper, spyClick } = mountUpload({}, () => <button type="button">upload</button>)
      spyClick()
      const button = wrapper.find('button').element
      button.focus()
      button.click()
      expect(document.activeElement).toBe(root())
    })

    it('opens on Enter', async () => {
      const onClick = vi.fn()
      const { root, state, spyClick } = mountUpload({ onClick })
      const click = spyClick()
      press(root(), 'a')
      expect(click).not.toHaveBeenCalled()
      press(root(), 'Enter')
      expect(click).toHaveBeenCalledTimes(1)
      expect(onClick).toHaveBeenCalledTimes(1)

      state.openFileDialogOnClick = false
      await nextTick()
      press(root(), 'Enter')
      state.openFileDialogOnClick = true
      state.disabled = true
      await nextTick()
      press(root(), 'Enter')
      expect(click).toHaveBeenCalledTimes(1)
    })

    it('leaves Enter to a control inside', () => {
      const onClick = vi.fn()
      const { root, spyClick } = mountUpload({ onClick })
      const click = spyClick()
      const field = document.createElement('input')
      root().append(field)
      press(field, 'Enter')
      expect(click).not.toHaveBeenCalled()
      expect(onClick).not.toHaveBeenCalled()
    })
  })

  it('calls onMouseEnter and onMouseLeave', async () => {
    const onMouseEnter = vi.fn()
    const onMouseLeave = vi.fn()
    const { root, state } = mountUpload({ onMouseEnter, onMouseLeave })
    const move = () => ['mouseenter', 'mouseleave'].forEach(type => root().dispatchEvent(new MouseEvent(type)))
    move()
    expect(onMouseEnter).toHaveBeenCalledTimes(1)
    expect(onMouseLeave).toHaveBeenCalledTimes(1)
    state.disabled = true
    await nextTick()
    move()
    expect(onMouseEnter).toHaveBeenCalledTimes(1)
  })

  it('keeps the listeners of the user next to its own', () => {
    const listeners = { onKeydown: vi.fn(), onDrop: vi.fn(), onMouseenter: vi.fn() }
    const customRequest = vi.fn()
    const { root } = mountUpload({ ...listeners, customRequest })
    press(root(), 'a')
    const event = new Event('drop', { bubbles: true, cancelable: true })
    root().dispatchEvent(event)
    root().dispatchEvent(new MouseEvent('mouseenter'))
    for (const listener of Object.values(listeners))
      expect(listener).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('listens for pasted files while `pastable`', async () => {
    const customRequest = vi.fn()
    const { state, wrapper } = mountUpload({ customRequest, accept: '.png' })
    const paste = async () => {
      const event = Object.assign(new Event('paste', { bubbles: true, cancelable: true }), {
        clipboardData: { items: [], files: [new File(['x'], 'a.png')] },
      })
      document.dispatchEvent(event)
      await new Promise(resolve => setTimeout(resolve, 10))
      return event.defaultPrevented
    }
    expect(await paste()).toBe(false)
    state.pastable = true
    await nextTick()
    expect(await paste()).toBe(true)
    expect(customRequest).toHaveBeenCalledTimes(1)
    state.pastable = false
    await nextTick()
    expect(await paste()).toBe(false)
    state.pastable = true
    await nextTick()
    wrapper.unmount()
    expect(await paste()).toBe(false)
    expect(customRequest).toHaveBeenCalledTimes(1)
  })

  it('exposes abort and retry, and aborts when unmounted', async () => {
    const abort = vi.fn()
    const files: any[] = []
    const customRequest = vi.fn(({ file }: any) => {
      files.push(file)
      return { abort: () => abort(file.name) }
    })
    const { upload, input, wrapper } = mountUpload({ customRequest })
    selectFiles(input(), 'a', 'b', 'c')
    await vi.waitFor(() => expect(files).toHaveLength(3))
    upload.value.abort(files[1])
    expect(abort.mock.calls).toEqual([['b']])
    upload.value.abort(files[1])
    expect(abort).toHaveBeenCalledTimes(1)
    upload.value.retry(files[1])
    await vi.waitFor(() => expect(files).toHaveLength(4))
    wrapper.unmount()
    expect(abort.mock.calls.flat().sort()).toEqual(['a', 'b', 'b', 'c'])
  })

  it('updates its content', async () => {
    const text = ref('one')
    const { root } = mountUpload({}, () => <b>{text.value}</b>)
    expect(root().querySelector('input + b')!.textContent).toBe('one')
    text.value = 'two'
    await nextTick()
    expect(root().textContent).toBe('two')
  })
})
