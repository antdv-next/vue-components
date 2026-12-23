import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineVaporComponent, nextTick, shallowRef } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import createNode from '../../src/createNode'
import renderAround from '../../src/renderAround'
import FadeAround from './FadeAround.vue'

type Render = (node: any) => any

function around(name: string, ...nodes: Node[]) {
  const el = document.createElement(name)
  el.append(...nodes)
  return el
}

/** Mounts an element with an input, and returns a way to change what is around it. */
function mountAround(first?: Render, container?: Node) {
  const content = around('main', document.createElement('input'))
  const input = content.firstElementChild as HTMLInputElement
  const render = shallowRef(first)
  const { host } = mountVapor(defineVaporComponent(() => renderAround(content, () => render.value)))
  container?.appendChild(host)
  return {
    host,
    content,
    input,
    show: async (next?: Render) => {
      render.value = next
      await nextTick()
    },
  }
}

const wait = () => new Promise(resolve => setTimeout(resolve, 60))

describe('renderAround', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([false, true])('is not animated away by a Transition of the wrapper, inside: %s', async (inside) => {
    const fade = () => (node: any) => createNode(FadeAround, () => ({ inside }), { default: () => node })
    const { host, content, show } = mountAround()
    await show(fade())
    await wait()
    expect(host.contains(content)).toBe(true)
    await show(fade())
    await wait()
    expect(host.contains(content)).toBe(true)
    await show()
    await wait()
    expect(host.contains(content)).toBe(true)
  })

  it('leaves everything where it is when the same element is returned again', async () => {
    const box = around('section', document.createElement('button'))
    const handle = box.firstElementChild as HTMLElement
    const wrap = (title: string) => (node: any) => {
      if (!box.contains(node))
        box.append(node)
      box.title = title
      return box
    }
    const { host, content, input, show } = mountAround(wrap('a'))
    const onBlur = vi.fn()
    input.addEventListener('blur', onBlur)
    input.focus()
    const observer = new MutationObserver(() => {})
    observer.observe(host, { childList: true, subtree: true })
    await show(wrap('b'))
    expect(box.title).toBe('b')
    expect(observer.takeRecords()).toEqual([])
    expect(onBlur).not.toHaveBeenCalled()
    handle.focus()
    await show(wrap('c'))
    expect(document.activeElement).toBe(handle)

    // It takes the place of others, and the other way round
    await show()
    expect([host.contains(content), box.isConnected]).toEqual([true, false])
    await show(wrap('d'))
    expect([box.isConnected, box.contains(content), box.title]).toEqual([true, true, 'd'])
  })

  it('stays in an element that gets one more around it', async () => {
    const box = document.createElement('section')
    const wrap = (node: any) => {
      box.append(node)
      return box
    }
    const { host, content, show } = mountAround(wrap)
    await show(node => around('aside', wrap(node)))
    expect(host.querySelector('aside > section > main')).toBe(content)
    await show(wrap)
    expect(host.querySelector('aside')).toBeNull()
    expect(host.querySelector('section > main')).toBe(content)
  })

  it('moves together with others that were next to it', async () => {
    const foot = document.createElement('footer')
    const beside: Render = node => [node, foot]
    const { host, content, show } = mountAround(beside)
    await show(node => around('section', node, foot))
    expect([...host.querySelector('section')!.children]).toEqual([content, foot])
    await show(node => around('section', foot, node))
    expect([...host.querySelector('section')!.children]).toEqual([foot, content])
    await show(node => [node, foot])
    expect(host.querySelector('section')).toBeNull()
    expect([...host.children]).toEqual([content, foot])
  })

  it('keeps the focus and the scroll position, but not against the function itself', async () => {
    const outside = document.body.appendChild(document.createElement('button'))
    const { content, input, show } = mountAround(node => around('section', node))
    // As a browser does
    const setTop = vi.fn()
    Object.defineProperty(content, 'scrollTop', { get: () => 60, set: setTop })
    input.focus()
    await show(node => around('section', node))
    expect(document.activeElement).toBe(input)
    expect(setTop).toHaveBeenLastCalledWith(60)
    await show((node) => {
      outside.focus()
      return around('section', node)
    })
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })

  it('keeps the focus in a shadow root', async () => {
    const owner = document.body.appendChild(document.createElement('div'))
    const root = owner.attachShadow({ mode: 'open' })
    const { input, show } = mountAround(node => around('section', node), root)
    input.focus()
    expect(root.activeElement).toBe(input)
    await show(node => around('section', node))
    expect(root.activeElement).toBe(input)
    owner.remove()
  })
})
