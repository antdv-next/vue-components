import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import Option from '../src/Option'
import Select from '../src/Select'

async function flushSelect() {
  await nextTick()
  await new Promise(resolve => setTimeout(resolve))
  await nextTick()
}

describe('select react sync', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('suppresses browser autocomplete on the search input by default', () => {
    const wrapper = mount(Select, {
      props: {
        showSearch: true,
      },
    })

    expect(wrapper.find('input').attributes('autocomplete')).toBe('off')
  })

  it('forwards autocomplete to the search input', () => {
    const wrapper = mount(Select, {
      props: {
        showSearch: true,
        autoComplete: 'organization-title',
      },
    })

    expect(wrapper.find('input').attributes('autocomplete')).toBe('organization-title')
    expect(wrapper.attributes('autocomplete')).toBeUndefined()
  })

  it('does not add has-value class when selected label is empty string', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        value: '',
        options: [{ value: '', label: '' }, { value: '1', label: '1' }],
      },
    })

    await flushSelect()

    expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)

    wrapper.unmount()
  })

  it('adds has-value class when selected label is number 0', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        value: 0,
        options: [{ value: 0, label: 0 }, { value: 1, label: 1 }],
      },
    })

    await flushSelect()

    expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(true)

    wrapper.unmount()
  })

  it('does not add has-value class when selected label is whitespace only', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        value: 'blank',
        options: [{ value: 'blank', label: '   ' }, { value: '1', label: '1' }],
      },
    })

    await flushSelect()

    expect(wrapper.find('.vc-select-content-has-value').exists()).toBe(false)

    wrapper.unmount()
  })

  it('does not prevent default on space when showSearch is enabled', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        showSearch: true,
        options: [{ value: 'test', label: 'test' }],
      },
    })

    await flushSelect()

    const input = wrapper.find('input')
    const event = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
    })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')

    input.element.dispatchEvent(event)

    expect(preventDefaultSpy).not.toHaveBeenCalled()

    wrapper.unmount()
  })

  it('prevents default on space when showSearch is disabled', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        options: [{ value: 'test', label: 'test' }],
      },
    })

    await flushSelect()

    const input = wrapper.find('input')
    const event = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      bubbles: true,
    })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')

    input.element.dispatchEvent(event)

    expect(preventDefaultSpy).toHaveBeenCalled()

    wrapper.unmount()
  })

  it('keeps dropdown open when mousedown on input in multiple mode', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        mode: 'multiple',
        showSearch: true,
        defaultOpen: true,
        options: [{ value: 'light', label: 'Light' }],
      },
    })

    await flushSelect()

    expect(document.body.querySelector('.vc-select-item-option-content')?.textContent?.trim()).toBe('Light')

    await wrapper.find('input').trigger('mousedown')
    await flushSelect()

    expect(document.body.querySelector('.vc-select-item-option-content')?.textContent?.trim()).toBe('Light')

    wrapper.unmount()
  })

  it('keeps the same popup node when maxTagCount collapses selected values', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        mode: 'multiple',
        defaultOpen: true,
        maxTagCount: 2,
        value: ['a', 'b'],
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
          { value: 'c', label: 'C' },
        ],
      },
    })

    await flushSelect()

    const popupBefore = document.body.querySelector('.vc-select-dropdown')
    expect(popupBefore).toBeTruthy()

    await wrapper.setProps({ value: ['a', 'b', 'c'] })
    await flushSelect()

    const popupAfter = document.body.querySelector('.vc-select-dropdown')
    expect(popupAfter).toBe(popupBefore)
    expect(document.body.textContent).toContain('+ 1')

    wrapper.unmount()
  })

  // Notify other empty combobox instances to drop latent open state.
  it('keeps only the last focused combobox open when shared options become available', async () => {
    const options = ref<{ value: string, label: string }[]>([])

    const wrapper = mount(() => (
      <div>
        {[0, 1, 2, 3].map(index => (
          <Select
            key={index}
            mode="combobox"
            notFoundContent={null}
            options={options.value}
            onSearch={index === 3
              ? (text: string) => {
                  options.value = text
                    ? [
                        { value: text, label: text },
                        { value: text.repeat(2), label: text.repeat(2) },
                      ]
                    : []
                }
              : undefined}
          />
        ))}
      </div>
    ), { attachTo: document.body })

    const inputs = wrapper.findAll('input')
    for (const input of inputs) {
      await input.trigger('mousedown')
      await flushSelect()
    }

    expect(document.querySelectorAll('.vc-select.vc-select-open')).toHaveLength(0)

    await inputs[3].setValue('a')
    await flushSelect()

    expect(document.querySelectorAll('.vc-select.vc-select-open')).toHaveLength(1)
    expect(wrapper.findAll('.vc-select')[3].classes()).toContain('vc-select-open')

    wrapper.unmount()
  })

  it('does not render content value in combobox mode with custom input', async () => {
    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        mode: 'combobox',
        value: '1',
        placeholder: 'Input value',
        getInputElement: () => <input />,
      },
      slots: {
        default: () => [
          <Option value="1">One</Option>,
          <Option value="2">Two</Option>,
        ],
      },
    })

    await flushSelect()

    expect(wrapper.find('.vc-select-content-value').exists()).toBe(false)
    expect(wrapper.find('.vc-select-placeholder').exists()).toBe(false)
    expect(wrapper.find('input').element.getAttribute('placeholder')).toBe('Input value')
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('1')

    wrapper.unmount()
  })

  it('merges custom raw input focus and blur handlers', async () => {
    const onFocus = vi.fn()
    const onBlur = vi.fn()

    const wrapper = mount(Select, {
      attachTo: document.body,
      props: {
        showSearch: true,
        options: [{ value: 'a', label: 'A' }],
        getRawInputElement: () => <input placeholder="focus me" onFocus={onFocus} onBlur={onBlur} />,
      },
    })

    await flushSelect()

    const input = wrapper.get('input')
    await input.trigger('focus')
    await input.trigger('blur')

    expect(onFocus).toHaveBeenCalled()
    expect(onBlur).toHaveBeenCalled()

    wrapper.unmount()
  })

  it('does not select the first option when submitting a custom tag with enter while open', async () => {
    const changes: string[][] = []
    const selects: string[] = []

    const App = defineComponent(() => {
      const value = ref<string[]>([])

      return () => (
        <Select
          open
          mode="tags"
          value={value.value}
          options={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ]}
          onChange={(nextValue) => {
            const mergedValue = Array.isArray(nextValue) ? nextValue : [nextValue]
            changes.push(mergedValue)
            value.value = mergedValue
          }}
          onSelect={(nextValue) => {
            selects.push(nextValue as string)
          }}
        />
      )
    })

    const wrapper = mount(App, {
      attachTo: document.body,
    })

    await flushSelect()

    const input = wrapper.get('input')
    await input.setValue('foo')
    await flushSelect()

    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    Object.defineProperty(event, 'which', { value: 13 })
    Object.defineProperty(event, 'keyCode', { value: 13 })
    input.element.dispatchEvent(event)

    await flushSelect()

    expect(changes).toEqual([['foo']])
    expect(selects).toEqual(['foo'])

    const selectedItems = Array.from(
      document.body.querySelectorAll('.vc-select-selection-item-content'),
    ).map(item => item.textContent?.trim())
    expect(selectedItems).toEqual(['foo'])

    wrapper.unmount()
  })

  // sync ant-design#58518 / rc-select: do not create a tag for a disabled option value
  it('does not create a tag matching a disabled option value', async () => {
    const changes: any[] = []

    const App = defineComponent(() => {
      const value = ref<string[]>([])
      return () => (
        <Select
          open
          mode="tags"
          value={value.value}
          options={[
            { value: 'a', label: 'A' },
            { value: 'disabled', label: 'Disabled', disabled: true },
          ]}
          onChange={(nextValue) => {
            const mergedValue = Array.isArray(nextValue) ? nextValue : [nextValue]
            changes.push(mergedValue)
            value.value = mergedValue
          }}
        />
      )
    })

    const wrapper = mount(App, { attachTo: document.body })
    await flushSelect()

    const input = wrapper.get('input')
    await input.setValue('disabled')
    await flushSelect()

    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    Object.defineProperty(event, 'which', { value: 13 })
    Object.defineProperty(event, 'keyCode', { value: 13 })
    input.element.dispatchEvent(event)
    await flushSelect()

    // Disabled option value must not become a tag
    expect(changes).toEqual([])

    wrapper.unmount()
  })

  it('passes focus options to the input', () => {
    const wrapper = mount(Select, { attachTo: document.body })
    const focus = vi.spyOn(wrapper.get('input').element, 'focus')

    ;(wrapper.vm as any).focus({ preventScroll: true })
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true })
    wrapper.unmount()
  })
})
