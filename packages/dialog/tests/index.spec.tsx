import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Dialog from '../src'

async function flushDialog() {
  await nextTick()
  vi.runAllTimers()
  await nextTick()
  await nextTick()
}

describe('@v-c/dialog', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('applies rootStyle to the root node', async () => {
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        getContainer: false,
        rootStyle: {
          fontSize: '18px',
        },
      },
    })

    await flushDialog()

    expect(wrapper.find('.vc-dialog-root').attributes('style')).toContain('font-size: 18px;')
  })

  it('calls afterOpenChange for both open and close', async () => {
    const afterOpenChange = vi.fn()
    const wrapper = mount(Dialog, {
      props: {
        visible: false,
        getContainer: false,
        afterOpenChange,
      },
    })

    await flushDialog()

    await wrapper.setProps({ visible: true })
    await flushDialog()

    await wrapper.setProps({ visible: false })
    await flushDialog()

    expect(afterOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('does not close when wrapper receives click without mask mousedown', async () => {
    const onClose = vi.fn()
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        getContainer: false,
        onClose,
      },
      slots: {
        default: () => <div>content</div>,
      },
    })

    await flushDialog()

    await wrapper.find('.vc-dialog-wrap').trigger('click')

    expect(onClose).not.toHaveBeenCalled()
  })

  it('supports semantic close classNames and styles', async () => {
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        getContainer: false,
        classNames: {
          close: 'custom-close',
        },
        styles: {
          close: {
            color: 'rgb(255, 0, 0)',
          },
        },
      },
    })

    await flushDialog()

    const closeButton = wrapper.find('.vc-dialog-close')

    expect(closeButton.classes()).toContain('custom-close')
    expect(closeButton.attributes('style')).toContain('color: rgb(255, 0, 0);')
  })

  it('forwards aria and data attributes from closable to the close button', async () => {
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        getContainer: false,
        closable: {
          'aria-label': 'Close dialog',
          'data-testid': 'dialog-close',
          'data-track-id': 'close-1',
        },
      },
    })

    await flushDialog()

    const closeButton = wrapper.find('.vc-dialog-close')
    expect(closeButton.attributes('aria-label')).toBe('Close dialog')
    expect(closeButton.attributes('data-testid')).toBe('dialog-close')
    expect(closeButton.attributes('data-track-id')).toBe('close-1')
  })

  it('calls closable.afterClose before dialog afterClose', async () => {
    const closableAfterClose = vi.fn()
    const afterClose = vi.fn()
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        getContainer: false,
        closable: {
          afterClose: closableAfterClose,
        },
        afterClose,
      },
    })

    await flushDialog()

    await wrapper.setProps({ visible: false })
    await flushDialog()

    expect(closableAfterClose).toHaveBeenCalledTimes(1)
    expect(afterClose).toHaveBeenCalledTimes(1)
    expect(closableAfterClose.mock.invocationCallOrder[0]).toBeLessThan(afterClose.mock.invocationCallOrder[0])
  })

  it('locks body scroll when scrollLock is true (default)', async () => {
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
      },
    })

    await flushDialog()

    const lockStyles = Array.from(document.querySelectorAll('style')).map(node => node.innerHTML).join('\n')
    expect(lockStyles).toContain('overflow-y: hidden')
    wrapper.unmount()
  })

  it('does not lock body scroll when scrollLock is false', async () => {
    const wrapper = mount(Dialog, {
      props: {
        visible: true,
        scrollLock: false,
      },
    })

    await flushDialog()

    const lockStyles = Array.from(document.querySelectorAll('style')).map(node => node.innerHTML).join('\n')
    expect(lockStyles).not.toContain('overflow-y: hidden')
    wrapper.unmount()
  })

  describe('title semantics', () => {
    it('exposes the title as a heading that labels the dialog', async () => {
      const wrapper = mount(Dialog, {
        props: { visible: true, getContainer: false, title: 'bamboo' },
      })
      await flushDialog()

      const dialog = wrapper.find('[role="dialog"]')
      const heading = wrapper.find('[role="heading"]')

      expect(heading.exists()).toBe(true)
      expect(heading.text()).toBe('bamboo')
      expect(heading.attributes('aria-level')).toBe('2')
      expect(heading.classes()).toContain('vc-dialog-title')
      expect(heading.element.parentElement!.classList.contains('vc-dialog-header')).toBe(true)
      const id = heading.attributes('id')
      expect(id).toBeTruthy()
      expect(dialog.attributes('aria-labelledby')).toBe(id)
    })

    it('does not render a heading or a label without title', async () => {
      const wrapper = mount(Dialog, {
        props: { visible: true, getContainer: false },
      })
      await flushDialog()

      expect(wrapper.find('[role="heading"]').exists()).toBe(false)
      expect(wrapper.find('[role="dialog"]').attributes('aria-labelledby')).toBeUndefined()
    })
  })

  it('keeps updating a dialog nested in the content of a closed one', async () => {
    const Demo = (props: { outer: boolean, inner: boolean }) => (
      <Dialog visible={props.outer} wrapClassName="outer">
        <Dialog visible={props.inner} wrapClassName="inner">inner</Dialog>
      </Dialog>
    )
    Demo.props = ['outer', 'inner']
    const wrapper = mount(Demo, {
      props: { outer: true, inner: false },
      global: { stubs: { transition: false } },
    })
    await flushDialog()

    await wrapper.setProps({ outer: false, inner: true })
    await flushDialog()
    expect(document.querySelector<HTMLElement>('.outer')!.style.display).toBe('none')
    expect(document.querySelector<HTMLElement>('.inner')!.style.display).toBe('')

    await wrapper.setProps({ inner: false })
    await flushDialog()
    expect(document.querySelector<HTMLElement>('.inner')!.style.display).toBe('none')
    wrapper.unmount()
  })
})
