import { expect, it } from 'vitest'
import { createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Cascader from '../src'
import { isVapor } from './shared'

const Label = (props: { text: string }) => h('b', props.text)
Label.props = ['text']

// In a hydrated app a component vnode that is rendered twice adopts its first DOM node.
// There is no server rendering of the Vapor build.
it.skipIf(isVapor)('shows component labels in the selector and in every column after hydration', async () => {
  const value = shallowRef<string[]>(['a', 'a1'])
  const options = ['a', 'b'].map(key => ({
    value: key,
    label: h(Label, { text: key }),
    children: [{ value: `${key}1`, label: h(Label, { text: `${key}1` }) }],
  }))
  const render = () => <Cascader open value={value.value} options={options as any} />

  const container = document.createElement('div')
  document.body.appendChild(container)
  container.innerHTML = await renderToString(createSSRApp(render))
  const app = createSSRApp(render)
  app.mount(container)
  await nextTick()
  await nextTick()

  const texts = (selector: string) => Array.from(document.querySelectorAll(selector), node => node.textContent)

  for (const key of ['a', 'b', 'a', 'b']) {
    value.value = [key, `${key}1`]
    await nextTick()
    expect(texts('.vc-cascader-content b')).toEqual([key, `${key}1`])

    const index = key === 'a' ? 0 : 1
    document.querySelectorAll<HTMLElement>('.vc-cascader-menu:first-child .vc-cascader-menu-item')[index]!.click()
    await nextTick()
    expect(texts('.vc-cascader-menu-item-content b')).toEqual(['a', 'b', `${key}1`])
  }
  app.unmount()
  container.remove()
})
