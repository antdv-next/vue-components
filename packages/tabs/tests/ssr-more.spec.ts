import { expect, it } from 'vitest'
import { createSSRApp, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import OperationNode from '../src/TabNavList/OperationNode.vue'
import TabNode from '../src/TabNavList/TabNode.vue'

function Label(props: { text: string }) {
  return h('b', props.text)
}
Label.props = ['text']

// In a hydrated app a component vnode that is rendered twice adopts its first DOM node
it('shows component labels and icons in the bar and in the dropdown after hydration', async () => {
  const open = ref(false)
  const bar = ref(true)
  const editable = { onEdit: () => {}, removeIcon: h(Label, { text: 'x' }) }
  const tabs = [1, 2, 3].map(i => ({
    key: `${i}`,
    label: i === 2 ? h('span', [h(Label, { text: `tab${i}` })]) : h(Label, { text: `tab${i}` }),
    icon: h(Label, { text: 'icon' }),
  }))
  const render = () => h('div', [
    h('div', { class: 'bar' }, (bar.value ? tabs : []).map(tab => h(TabNode as any, { key: tab.key, prefixCls: 'tabs', tab, closable: true, editable }))),
    h(OperationNode as any, { prefixCls: 'tabs', id: 'id', tabs, editable, more: { open: open.value } }),
  ])

  const container = document.createElement('div')
  document.body.appendChild(container)
  container.innerHTML = await renderToString(createSSRApp(render))
  const app = createSSRApp(render)
  app.mount(container)
  await nextTick()

  const texts = (selector: string) => Array.from(document.querySelectorAll(selector), node => node.textContent)
  for (const nextOpen of [true, false, true]) {
    open.value = nextOpen
    bar.value = false
    await nextTick()
    bar.value = true
    await nextTick()
    expect(texts('.bar b')).toEqual(['icon', 'tab1', 'x', 'icon', 'tab2', 'x', 'icon', 'tab3', 'x'])
    expect(texts('.tabs-dropdown-menu b')).toEqual(['tab1', 'x', 'tab2', 'x', 'tab3', 'x'])
  }
  app.unmount()
  container.remove()
})
