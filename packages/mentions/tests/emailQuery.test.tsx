import KeyCode from '@v-c/util/dist/KeyCode'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Mentions from '../src'

const defaultOptions = [
  { value: 'bamboo', label: 'Bamboo' },
  { value: 'light', label: 'Light' },
  { value: 'cat', label: 'Cat' },
]

let wrapper: ReturnType<typeof mount>

function mountMentions(props: Record<string, any> = {}) {
  wrapper = mount(Mentions as any, {
    attachTo: document.body,
    props: { options: defaultOptions, ...props },
  })
}

async function press(which: number, key = '') {
  const textarea = wrapper.find('textarea').element
  for (const type of ['keydown', 'keyup']) {
    const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true })
    Object.defineProperty(event, 'which', { value: which })
    Object.defineProperty(event, 'keyCode', { value: which })
    textarea.dispatchEvent(event)
    await nextTick()
  }
}

async function input(text: string) {
  const textarea = wrapper.find('textarea')
  await textarea.setValue(text)
  textarea.element.setSelectionRange(text.length, text.length)
  await press(0, text.at(-1))
}

function renderedOptions() {
  return Array.from(document.body.querySelectorAll('.vc-mentions-dropdown-menu-item'))
    .map(item => item.textContent?.trim())
}

// react-component/mentions#345
describe('mentions email query', () => {
  afterEach(() => {
    wrapper.unmount()
    document.body.innerHTML = ''
  })

  it('keeps the active mention when typing an email address', async () => {
    const onSearch = vi.fn()
    const onChange = vi.fn()
    mountMentions({
      options: [
        { value: 'alex@example.com', label: 'Alex' },
        { value: 'jack@example.com', label: 'Jack' },
      ],
      onSearch,
      onChange,
    })

    await input('Hi @jack')
    await input('Hi @jack@')
    expect(onSearch).toHaveBeenLastCalledWith('jack@', '@')
    await input('Hi @jack@ex')
    expect(onSearch).toHaveBeenLastCalledWith('jack@ex', '@')
    expect(renderedOptions()).toEqual(['Jack'])

    await press(KeyCode.ENTER, 'Enter')
    expect(onChange).toHaveBeenLastCalledWith('Hi @jack@example.com ')
  })

  it('keeps the full email query for remote search', async () => {
    const onSearch = vi.fn()
    mountMentions({ options: [], onSearch, filterOption: false })
    await input('@')
    await input('@jack@example.com')
    expect(onSearch).toHaveBeenLastCalledWith('jack@example.com', '@')
  })

  it('validates the full query once and respects a custom rejection', async () => {
    const validateSearch = vi.fn((query: string) => !query.includes('@'))
    const onSearch = vi.fn()
    mountMentions({ validateSearch, onSearch })
    await input('@a')
    expect(wrapper.find('.vc-mentions-measure').exists()).toBe(true)
    validateSearch.mockClear()
    onSearch.mockClear()

    await input('@a@cat')
    expect(validateSearch).toHaveBeenCalledTimes(1)
    expect(validateSearch).toHaveBeenCalledWith('a@cat', ' ')
    expect(onSearch).not.toHaveBeenCalled()
    expect(wrapper.find('.vc-mentions-measure').exists()).toBe(false)
  })

  it('starts a new search after cancelling an email mention', async () => {
    const onSearch = vi.fn()
    mountMentions({ onSearch })
    await input('@a')
    await press(KeyCode.ESC, 'Escape')
    await input('@a@cat')
    expect(onSearch).toHaveBeenLastCalledWith('cat', '@')
  })

  it.each([
    ['@a @cat', '@'],
    ['@a,@cat', '@'],
    ['@a#cat', '#'],
    ['@@cat', '@'],
  ])('starts a new search in %s', async (text, prefix) => {
    const onSearch = vi.fn()
    mountMentions({ onSearch, prefix: ['@', '#'], split: ',' })
    await input('@a')
    await input(text)
    expect(onSearch).toHaveBeenLastCalledWith('cat', prefix)
  })

  it.each(['#', '::'])('respects a pasted %s prefix before the last @', async (otherPrefix) => {
    const onSearch = vi.fn()
    mountMentions({ onSearch, prefix: ['@', otherPrefix] })
    await input('@a')
    await input(`@a${otherPrefix}b@cat`)
    expect(onSearch).toHaveBeenLastCalledWith('cat', '@')
    expect(renderedOptions()).toEqual(['Cat'])
  })

  it('preserves text before the last pasted mention with remote options', async () => {
    const onChange = vi.fn()
    mountMentions({
      prefix: ['@', '#'],
      filterOption: false,
      options: [{ value: 'cat', label: 'Cat' }],
      onChange,
    })
    await input('@a')
    await input('@a#b@cat')
    await press(KeyCode.ENTER, 'Enter')
    expect(onChange).toHaveBeenLastCalledWith('@a#b @cat ')
  })

  it('keeps an unconfigured # in the email query', async () => {
    const onSearch = vi.fn()
    mountMentions({ onSearch })
    await input('@a')
    await input('@a#b@cat')
    expect(onSearch).toHaveBeenLastCalledWith('a#b@cat', '@')
  })
})
