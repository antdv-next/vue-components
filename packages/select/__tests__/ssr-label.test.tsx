import { afterEach, describe, expect, it } from 'vitest'
import { createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Select from '../src'

const Label = (props: { text: string }) => h('b', props.text)
Label.props = ['text']
const WithIcon = (props: { icon: any }) => h('span', [props.icon])
WithIcon.props = ['icon']

const texts = (selector: string) => Array.from(document.querySelectorAll(selector), node => node.textContent)

// The output for Vapor cannot be rendered on the server.
// In a hydrated app a component vnode that is rendered twice adopts its first DOM node
describe.skipIf((Select as any).__vapor)('component labels after hydration', () => {
  let cleanup: () => void

  async function hydrate(render: () => any) {
    const container = document.createElement('div')
    document.body.appendChild(container)
    container.innerHTML = await renderToString(createSSRApp(render))
    const app = createSSRApp(render)
    app.mount(container)
    cleanup = () => {
      app.unmount()
      container.remove()
    }
    await nextTick()
    await nextTick()
  }

  afterEach(() => {
    cleanup()
  })

  const createOptions = () => ['a', 'b', 'c'].map((value, index) => ({
    value,
    // Alone, and inside of an element
    label: index % 2 ? h('span', [h(Label, { text: value })]) : h(Label, { text: value }),
  }))

  it('shows the label in the selector and in the list', async () => {
    const value = shallowRef('a')
    const options = createOptions()
    await hydrate(() => <Select open virtual={false} value={value.value} options={options} />)

    for (const next of ['a', 'b', 'c', 'a']) {
      value.value = next
      await nextTick()
      expect(texts('.vc-select-content b')).toEqual([next])
      expect(texts('.vc-select-item-option-content b')).toEqual(['a', 'b', 'c'])
    }
  })

  it('shows the label in every tag', async () => {
    const value = shallowRef<string[]>(['a'])
    const options = createOptions()
    await hydrate(() => <Select open mode="multiple" virtual={false} value={value.value} options={options} />)

    for (const next of [['a'], ['a', 'b', 'c'], ['b'], ['b', 'a']]) {
      value.value = next
      await nextTick()
      expect(texts('.vc-select-selection-item-content b')).toEqual(next)
      expect(texts('.vc-select-item-option-content b')).toEqual(['a', 'b', 'c'])
    }
  })

  it('shows the label of an option and a group that was filtered out before', async () => {
    const searchValue = shallowRef('')
    const options = [{ label: h(Label, { text: 'group' }), options: createOptions() }]
    await hydrate(() => (
      <Select
        open
        virtual={false}
        showSearch
        searchValue={searchValue.value}
        optionFilterProp="value"
        options={options}
      />
    ))

    for (const [search, expected] of [['', ['a', 'b', 'c']], ['b', ['b']], ['', ['a', 'b', 'c']]] as const) {
      searchValue.value = search
      await nextTick()
      await nextTick()
      expect(texts('.vc-select-item-group b')).toEqual(['group'])
      expect(texts('.vc-select-item-option-content b')).toEqual(expected)
    }
  })

  it('shows a vnode that is in the props of the label', async () => {
    const value = shallowRef('a')
    const options = ['a', 'b'].map(value => ({ value, label: h(WithIcon, { icon: h(Label, { text: value }) }) }))
    await hydrate(() => <Select open virtual={false} value={value.value} options={options} />)

    for (const next of ['a', 'b', 'a']) {
      value.value = next
      await nextTick()
      expect(texts('.vc-select-content b')).toEqual([next])
      expect(texts('.vc-select-item-option-content b')).toEqual(['a', 'b'])
    }
  })
})
