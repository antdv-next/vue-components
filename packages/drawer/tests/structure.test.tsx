import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, onUnmounted, ref, shallowReactive } from 'vue'
import Drawer from '../src'

const isVapor = !!(Drawer as any).__vapor

function clean(html: string) {
  return html.replace(/<!--[\s\S]*?-->/g, '')
}

/** Vapor sets static attributes before the others. */
function sortAttributes(html: string) {
  return html.replace(/<(\w+)((?: [\w-]+="[^"]*")+)/g, (_, tag, attrs) =>
    `<${tag} ${attrs.match(/[\w-]+="[^"]*"/g).sort().join(' ')}`)
}

function expectHtml(html: string, expected: string) {
  const format = isVapor ? sortAttributes : (value: string) => value
  expect(format(clean(html))).toBe(format(expected))
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!

function mountDrawer(props: Record<string, any> = {}, content?: () => any) {
  const state = shallowReactive<Record<string, any>>({ open: true, getContainer: false, ...props })
  const wrapper = mount(() => <Drawer {...state}>{content?.()}</Drawer>, {
    attachTo: document.body,
    global: { stubs: { transition: false } },
  })
  return { state, wrapper }
}

async function flush() {
  for (let i = 0; i < 3; i++) {
    await nextTick()
    vi.runAllTimers()
  }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.restoreAllMocks()
})
// Runs before the one above
enableAutoUnmount(afterEach)

describe('drawer structure', () => {
  it('declares the same props and defaults as ever', () => {
    const { props, name } = Drawer as any
    expect(name).toBe('Drawer')
    expect(Object.keys(props).sort()).toMatchInlineSnapshot(`
      [
        "afterOpenChange",
        "autoFocus",
        "classNames",
        "defaultSize",
        "destroyOnHidden",
        "drawerRender",
        "focusTrap",
        "focusTriggerAfterClose",
        "forceRender",
        "getContainer",
        "height",
        "id",
        "keyboard",
        "mask",
        "maskClassName",
        "maskClosable",
        "maskMotion",
        "maskStyle",
        "maxSize",
        "motion",
        "onClick",
        "onClose",
        "onKeyDown",
        "onKeyUp",
        "onMouseEnter",
        "onMouseLeave",
        "onMouseOver",
        "open",
        "panelRef",
        "placement",
        "prefixCls",
        "push",
        "resizable",
        "rootClassName",
        "rootStyle",
        "size",
        "styles",
        "width",
        "wrapperClassName",
        "zIndex",
      ]
    `)
    const defaults = Object.fromEntries(Object.keys(props).filter(key => 'default' in props[key]).sort().map(key => [key, props[key].default]))
    expect(defaults).toMatchInlineSnapshot(`
      {
        "autoFocus": true,
        "destroyOnHidden": false,
        "focusTrap": undefined,
        "focusTriggerAfterClose": undefined,
        "forceRender": undefined,
        "getContainer": undefined,
        "keyboard": true,
        "mask": true,
        "maskClosable": true,
        "open": undefined,
        "placement": "right",
        "prefixCls": "vc-drawer",
        "push": undefined,
        "resizable": undefined,
      }
    `)
  })

  it('renders the default structure', async () => {
    mountDrawer({}, () => <p>content</p>)
    await flush()
    expectHtml($('.vc-drawer').outerHTML, '<div class="vc-drawer vc-drawer-right vc-drawer-open vc-drawer-inline" tabindex="-1"><div class="vc-drawer-mask"></div><div class="vc-drawer-content-wrapper" style="width: 378px;"><div class="vc-drawer-section" role="dialog" aria-modal="true"><p>content</p></div></div></div>')
  })

  it('renders with every class, style and attribute', async () => {
    mountDrawer({
      'prefixCls': 'x',
      'placement': 'top',
      'height': 200,
      'id': 'my-id',
      'class': 'c-section',
      'style': { color: 'red' },
      'rootClassName': 'c-root',
      'rootStyle': { color: 'blue' },
      'zIndex': 9,
      'maskClassName': 'c-mask',
      'maskStyle': { top: '1px' },
      'classNames': { mask: 'cn-mask', wrapper: 'cn-wrapper', section: 'cn-section', dragger: 'cn-dragger' },
      'styles': { mask: { left: '1px' }, wrapper: { left: '2px' }, section: { left: '3px' }, dragger: { left: '4px' } },
      'resizable': true,
      'role': 'alertdialog',
      'aria-label': 'label',
      'data-test': '1',
      'title': 'lost',
    }, () => 'content')
    await flush()
    expectHtml($('.x').outerHTML, '<div class="x x-top c-root x-open x-inline" style="color: blue; z-index: 9;" tabindex="-1"><div class="x-mask cn-mask c-mask" style="top: 1px; left: 1px;"></div><div class="x-content-wrapper cn-wrapper" style="height: 200px; left: 2px;" data-test="1"><div class="x-resizable-dragger x-resizable-dragger-top x-resizable-dragger-vertical cn-dragger" style="left: 4px;"></div><div class="x-section c-section cn-section" style="color: red; left: 3px;" role="alertdialog" aria-label="label" aria-modal="true" id="my-id">content</div></div></div>')
  })

  it('adds and removes attributes', async () => {
    const { state } = mountDrawer()
    await flush()
    state['data-a'] = '1'
    state['aria-label'] = 'a'
    state.class = 'later'
    state.style = { color: 'red' }
    await flush()
    const wrapper = $('.vc-drawer-content-wrapper')
    const section = $('.vc-drawer-section')
    expect(wrapper.dataset.a).toBe('1')
    expect(section.dataset.a).toBeUndefined()
    expect(section.getAttribute('aria-label')).toBe('a')
    expect(section.className).toBe('vc-drawer-section later')
    expect(section.style.color).toBe('red')
    delete state['data-a']
    delete state['aria-label']
    delete state.class
    delete state.style
    await flush()
    expect(wrapper.dataset.a).toBeUndefined()
    expect(section.hasAttribute('aria-label')).toBe(false)
    expect(section.className).toBe('vc-drawer-section')
    expect(section.style.color).toBe('')
  })

  it.each([
    ['left', { width: 100 }, { width: '100px', height: '' }],
    ['right', { width: '30%' }, { width: '30%', height: '' }],
    ['right', {}, { width: '378px', height: '' }],
    ['top', { height: 100, width: 50 }, { width: '', height: '100px' }],
    ['bottom', {}, { width: '', height: '' }],
    ['bottom', { size: 80, height: 100 }, { width: '', height: '80px' }],
    ['left', { defaultSize: 120 }, { width: '120px', height: '' }],
    ['left', { defaultSize: 120, width: 60 }, { width: '60px', height: '' }],
  ])('has the size of placement %s with %o', async (placement, props, expected) => {
    mountDrawer({ placement, ...props })
    await flush()
    expect($('.vc-drawer').classList).toContain(`vc-drawer-${placement}`)
    const { width, height } = $('.vc-drawer-content-wrapper').style
    expect({ width, height }).toEqual(expected)
  })

  it('updates everything while open', async () => {
    const title = ref('one')
    const { state } = mountDrawer({ placement: 'left', width: 100 }, () => <input class="field" title={title.value} />)
    await flush()
    title.value = 'two'
    state.placement = 'top'
    state.height = 50
    state.mask = false
    state.rootClassName = 'root'
    state.resizable = true
    state.getContainer = 'body'
    await flush()
    expect($('.vc-drawer').className).toBe('vc-drawer vc-drawer-top root vc-drawer-open')
    expect($('.vc-drawer-mask')).toBeNull()
    expect($('.vc-drawer-content-wrapper').style.height).toBe('50px')
    expect($('.vc-drawer-resizable-dragger')).not.toBeNull()
    expect($('.field').title).toBe('two')
    state.getContainer = false
    state.mask = true
    state.resizable = false
    await flush()
    expect($('.vc-drawer').className).toBe('vc-drawer vc-drawer-top root vc-drawer-open vc-drawer-inline')
    expect($('.vc-drawer-mask')).not.toBeNull()
    expect($('.vc-drawer-resizable-dragger')).toBeNull()
  })
})

describe('drawer events of the panel', () => {
  it('calls each of them', async () => {
    const names = ['onMouseEnter', 'onMouseOver', 'onMouseLeave', 'onClick', 'onKeyDown', 'onKeyUp']
    const listeners = Object.fromEntries(names.map(name => [name, vi.fn()]))
    const { state } = mountDrawer(listeners)
    await flush()
    vi.advanceTimersByTime(5)
    const fire = () => names.forEach(name => $('.vc-drawer-section').dispatchEvent(new Event(name.slice(2).toLowerCase())))
    fire()
    names.forEach(name => expect(listeners[name], name).toHaveBeenCalledTimes(1))
    // Without them, and with a list of them
    names.forEach(name => delete state[name])
    await flush()
    fire()
    names.forEach(name => expect(listeners[name], name).toHaveBeenCalledTimes(1))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const others = [vi.fn(), vi.fn()]
    state.onClick = others
    await flush()
    vi.advanceTimersByTime(5)
    fire()
    expect(others.map(fn => fn.mock.calls.length)).toEqual([1, 1])
  })
})

describe('drawer drawerRender', () => {
  it('may return the content, a list, text and nothing', async () => {
    const mode = ref('same')
    mountDrawer({
      drawerRender: (node: any) => ({ same: node, list: [<h1>before</h1>, node], text: 'text', none: null } as any)[mode.value],
    }, () => <i>content</i>)
    await flush()
    const content = () => Array.from($('.vc-drawer-content-wrapper').children, el => el.className || el.tagName)
    expect(content()).toEqual(['vc-drawer-section'])
    mode.value = 'list'
    await flush()
    expect(content()).toEqual(['H1', 'vc-drawer-section'])
    mode.value = 'text'
    await flush()
    expect(content()).toEqual([])
    expect($('.vc-drawer-content-wrapper').textContent).toBe('text')
    mode.value = 'none'
    await flush()
    expect($('.vc-drawer-content-wrapper').textContent).toBe('')
    mode.value = 'same'
    await flush()
    expect(content()).toEqual(['vc-drawer-section'])
    expect($('.vc-drawer-section').innerHTML).toContain('<i>content</i>')
  })

  // In Vapor the content is a DOM node, which cannot be the child of a vnode or cloned. See tests/vapor.
  it.skipIf(isVapor)('can wrap and clone the content, which keeps its state', async () => {
    const left = ref(0)
    const text = ref('one')
    const onGone = vi.fn()
    const onMousedown = vi.fn()
    const Child = defineComponent(() => {
      onUnmounted(onGone)
      return () => <input class="field" />
    })
    const { wrapper } = mountDrawer({
      class: 'own',
      drawerRender: (node: any) => (
        <div class="wrap" style={{ left: `${left.value}px` }}>
          {cloneVNode(node, { 'class': 'cloned', 'style': { color: 'red' }, 'aria-label': 'label', onMousedown })}
        </div>
      ),
    }, () => [<Child />, text.value])
    await flush()
    const section = $('.vc-drawer-section')
    expect(section.parentElement).toBe($('.wrap'))
    expect(section.className).toBe('vc-drawer-section own cloned')
    expect(section.style.color).toBe('red')
    expect(section.getAttribute('aria-label')).toBe('label')
    const field = $('.field')
    left.value = 5
    text.value = 'two'
    await flush()
    expect($('.wrap').style.left).toBe('5px')
    expect(section.textContent).toBe('two')
    expect($('.field')).toBe(field)
    wrapper.unmount()
    expect(onGone).toHaveBeenCalledTimes(1)
  })
})
