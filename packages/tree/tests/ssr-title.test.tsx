import { expect, it } from 'vitest'
import { createSSRApp, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Tree from '../src'

const Label = (props: { text: string }) => h('b', props.text)
Label.props = ['text']
const Wrap = (props: { content: any }) => h('span', [props.content])
Wrap.props = ['content']

// The Vapor output has no server rendering. A server uses the one for the Virtual DOM.
// In a hydrated app a component vnode that is rendered again adopts its first DOM node
it.skipIf((Tree as any).__vapor)('shows component titles and icons again when a node is expanded after hydration', async () => {
  const expandedKeys = shallowRef(['0'])
  const treeData = [{
    key: '0',
    title: h(Label, { text: 'parent' }),
    children: [1, 2].map(i => ({
      key: `${i}`,
      // Also in a list, and in the props of another component
      title: i === 1 ? h(Label, { text: `child${i}` }) : [h(Label, { text: `child${i}` })],
      icon: i === 1 ? h(Label, { text: 'icon' }) : h(Wrap, { content: h(Label, { text: 'icon' }) }),
      switcherIcon: h(Label, { text: 'switcher' }),
    })),
  }]
  const render = () => (
    <Tree treeData={treeData as any} expandedKeys={expandedKeys.value} motion={null as any} virtual={false} />
  )

  const container = document.createElement('div')
  document.body.appendChild(container)
  container.innerHTML = await renderToString(createSSRApp(render))
  const app = createSSRApp(render)
  app.mount(container)
  await nextTick()

  const texts = () => Array.from(container.querySelectorAll('.vc-tree-list-holder-inner b'), node => node.textContent)
  const child = (i: number) => ['switcher', 'icon', `child${i}`]
  const expanded = ['parent', ...child(1), ...child(2)]
  expect(texts()).toEqual(expanded)

  for (const [keys, expected] of [[[], ['parent']], [['0'], expanded], [[], ['parent']], [['0'], expanded]] as const) {
    expandedKeys.value = [...keys]
    await nextTick()
    await nextTick()
    expect(texts()).toEqual(expected)
  }
  app.unmount()
  container.remove()
})
