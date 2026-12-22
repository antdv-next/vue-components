import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, shallowRef } from 'vue'
import useRenderNode from '../src/hooks/useRenderNode'

const Content = defineComponent({
  props: ['node'],
  setup(props) {
    const renderNode = useRenderNode()
    return () => h('div', [h(renderNode(props.node))])
  },
})

describe('useRenderNode', () => {
  it.each([
    ['text', () => 'a', 'a'],
    ['zero', () => 0, '0'],
    ['nothing', () => null, ''],
    ['vnode', () => <b>x</b>, '<b>x</b>'],
    ['array', () => ['a', <b>x</b>, null], 'a<b>x</b>'],
    ['boolean', () => true, ''],
    ['function', () => () => <b>x</b>, '<b>x</b>'],
    ['function returning text', () => () => 'text', 'text'],
    ['function returning zero', () => () => 0, '0'],
    ['function returning nothing', () => () => undefined, ''],
  ])('renders %s', (_, node, html) => {
    const wrapper = mount(() => <Content node={node()} />)
    expect(wrapper.find('div').element.innerHTML.replace(/<!--.*?-->/g, '')).toBe(html)
  })

  it('keeps the state of the content while its function changes', async () => {
    const tick = shallowRef(0)
    const wrapper = mount(() => <Content node={((n: number) => () => <i>{n}</i>)(tick.value)} />)
    const el = wrapper.find('i').element
    tick.value++
    await nextTick()
    expect(wrapper.find('i').element).toBe(el)
    expect(el.textContent).toBe('1')
  })
})
