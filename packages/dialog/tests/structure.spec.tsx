import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cloneVNode, defineComponent, nextTick, onUnmounted, ref, shallowRef } from 'vue'
import Dialog, { Panel } from '../src'

const isVapor = !!(Dialog as any).__vapor
const global = { stubs: { transition: false } }

function clean(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/ (id|aria-labelledby)="[^"]*"/g, ' $1="ID"')
    .replace(/\n\s*/g, '')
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

async function flush() {
  for (let i = 0; i < 3; i++) {
    await nextTick()
    vi.runAllTimers()
  }
  // Vue ignores a bubbling event of the very moment the listener was added
  vi.advanceTimersByTime(1)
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

describe('dialog structure', () => {
  it('declares the same props and defaults as ever', () => {
    const { props, name } = Dialog as any
    expect(name).toBe('Dialog')
    expect(Object.keys(props).sort()).toMatchInlineSnapshot(`
      [
        "afterClose",
        "afterOpenChange",
        "animation",
        "bodyProps",
        "bodyStyle",
        "children",
        "className",
        "classNames",
        "closable",
        "closeIcon",
        "destroyOnHidden",
        "focusTrap",
        "focusTriggerAfterClose",
        "footer",
        "forceRender",
        "getContainer",
        "height",
        "keyboard",
        "mask",
        "maskAnimation",
        "maskClosable",
        "maskProps",
        "maskStyle",
        "maskTransitionName",
        "modalRender",
        "mousePosition",
        "onClose",
        "panelRef",
        "prefixCls",
        "rootClassName",
        "rootStyle",
        "scrollLock",
        "style",
        "styles",
        "title",
        "transitionName",
        "visible",
        "width",
        "wrapClassName",
        "wrapProps",
        "wrapStyle",
        "zIndex",
      ]
    `)
    const defaults = Object.fromEntries(Object.keys(props).filter(key => 'default' in props[key]).sort().map(key => [key, props[key].default]))
    expect(defaults).toMatchInlineSnapshot(`
      {
        "children": undefined,
        "closable": true,
        "closeIcon": undefined,
        "destroyOnHidden": false,
        "focusTrap": undefined,
        "focusTriggerAfterClose": true,
        "footer": undefined,
        "forceRender": false,
        "getContainer": undefined,
        "keyboard": true,
        "mask": true,
        "maskClosable": true,
        "prefixCls": "vc-dialog",
        "scrollLock": undefined,
        "title": undefined,
        "visible": undefined,
      }
    `)
    expect((Panel as any).name).toBe('Panel')
    expect(Object.keys((Panel as any).props).sort()).toMatchInlineSnapshot(`
      [
        "afterClose",
        "afterOpenChange",
        "animation",
        "ariaId",
        "bodyProps",
        "bodyStyle",
        "children",
        "className",
        "classNames",
        "closable",
        "closeIcon",
        "destroyOnHidden",
        "focusTrap",
        "focusTriggerAfterClose",
        "footer",
        "forceRender",
        "getContainer",
        "height",
        "holderRef",
        "isFixedPos",
        "keyboard",
        "mask",
        "maskAnimation",
        "maskClosable",
        "maskProps",
        "maskStyle",
        "maskTransitionName",
        "modalRender",
        "mousePosition",
        "onClose",
        "onMouseDown",
        "onMouseUp",
        "panelRef",
        "prefixCls",
        "rootClassName",
        "rootStyle",
        "scrollLock",
        "style",
        "styles",
        "title",
        "transitionName",
        "visible",
        "width",
        "wrapClassName",
        "wrapProps",
        "wrapStyle",
        "zIndex",
      ]
    `)
  })

  it('renders the default structure', async () => {
    mount(() => (
      <Dialog visible getContainer={false} title="Title" footer="Footer">
        <p>content</p>
      </Dialog>
    ), { attachTo: document.body, global })
    await flush()
    expectHtml($('.vc-dialog-root').outerHTML, '<div class="vc-dialog-root"><div class="vc-dialog-mask"></div><div class="vc-dialog-wrap"><div role="dialog" aria-labelledby="ID" aria-modal="true" class="vc-dialog" tabindex="-1"><div class="vc-dialog-container"><button type="button" aria-label="Close" class="vc-dialog-close"><span class="vc-dialog-close-x"></span></button><div class="vc-dialog-header"><div class="vc-dialog-title" id="ID" role="heading" aria-level="2">Title</div></div><div class="vc-dialog-body"><p>content</p></div><div class="vc-dialog-footer">Footer</div></div></div></div></div>')
  })

  it('renders with every class, style and extra props', async () => {
    const semantic = ['header', 'body', 'footer', 'container', 'title', 'wrapper', 'mask', 'close'] as const
    mount(() => (
      <Dialog
        visible
        getContainer={false}
        prefixCls="x"
        title="Title"
        footer="Footer"
        className="c-panel"
        rootClassName="c-root"
        wrapClassName="c-wrap"
        style={{ color: 'red' }}
        rootStyle={{ color: 'blue' }}
        wrapStyle={{ top: '1px' }}
        bodyStyle={{ top: '2px' }}
        maskStyle={{ top: '3px' }}
        width="30%"
        height={200}
        zIndex={9}
        bodyProps={{ 'data-body': '1', 'class': 'p-body' }}
        wrapProps={{ 'data-wrap': '1', 'class': 'p-wrap' }}
        maskProps={{ 'data-mask': '1', 'class': 'p-mask' } as any}
        classNames={Object.fromEntries(semantic.map(key => [key, `cn-${key}`]))}
        styles={Object.fromEntries(semantic.map((key, i) => [key, { left: `${i + 1}px` }]))}
        closable={{ 'closeIcon': 'x', 'disabled': true, 'aria-label': 'Shut' }}
      >
        content
      </Dialog>
    ), { attachTo: document.body, global })
    await flush()
    expectHtml($('.x-root').outerHTML, '<div class="x-root c-root" style="color: blue;"><div style="z-index: 9; top: 3px; left: 7px;" class="x-mask cn-mask p-mask" data-mask="1"></div><div class="x-wrap c-wrap cn-wrapper p-wrap" style="z-index: 9; top: 1px; left: 6px;" data-wrap="1"><div role="dialog" aria-labelledby="ID" aria-modal="true" style="color: red; width: 30%; height: 200px;" class="x c-panel" tabindex="-1"><div class="x-container cn-container" style="left: 4px;"><button type="button" aria-label="Shut" class="x-close cn-close" style="left: 8px;" disabled="">x</button><div class="x-header cn-header" style="left: 1px;"><div class="x-title cn-title" id="ID" role="heading" aria-level="2" style="left: 5px;">Title</div></div><div class="x-body cn-body p-body" style="top: 2px; left: 2px;" data-body="1">content</div><div class="x-footer cn-footer" style="left: 3px;">Footer</div></div></div></div></div>')
  })

  it('renders a panel on its own', async () => {
    const onClose = vi.fn()
    const onMouseDown = vi.fn()
    const onMouseUp = vi.fn()
    const holderRef = vi.fn()
    mount(() => (
      <Panel prefixCls="p" className="custom" visible closable width={100} data-lost="1" {...{ class: 'lost' }} onClose={onClose} onMouseDown={onMouseDown} onMouseUp={onMouseUp} holderRef={holderRef}>
        content
      </Panel>
    ), { attachTo: document.body, global })
    expectHtml(document.body.firstElementChild!.innerHTML, '<div role="dialog" aria-modal="true" style="width: 100px;" class="p custom" tabindex="-1"><div class="p-container"><button type="button" aria-label="Close" class="p-close"><span class="p-close-x"></span></button><div class="p-body">content</div></div></div>')
    expect(holderRef).toHaveBeenCalledWith($('.p'))
    await vi.advanceTimersByTimeAsync(5)
    $('.p-close').click()
    expect(onClose).toHaveBeenCalledTimes(1)
    $('.p').dispatchEvent(new MouseEvent('mousedown'))
    $('.p').dispatchEvent(new MouseEvent('mouseup'))
    expect(onMouseDown).toHaveBeenCalledTimes(1)
    expect(onMouseUp).toHaveBeenCalledTimes(1)
  })

  it('exposes focus on a panel', async () => {
    const panel = ref<any>()
    mount(() => <Panel ref={panel} prefixCls="p" visible />, { attachTo: document.body, global })
    panel.value.focus()
    expect(document.activeElement).toBe($('.p'))
  })

  it('calls every listener of a merged close event of a panel', async () => {
    const calls: number[] = []
    const onClose: any = [() => calls.push(1), () => calls.push(2)]
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    mount(() => <Panel prefixCls="p" closable onClose={onClose} />, { attachTo: document.body, global })
    await vi.advanceTimersByTimeAsync(5)
    $('.p-close').click()
    expect(calls).toEqual([1, 2])
  })

  it('renders each kind of close icon', async () => {
    const closable = shallowRef<any>(true)
    const closeIcon = shallowRef<any>()
    mount(() => <Dialog visible getContainer={false} closable={closable.value} closeIcon={closeIcon.value} />, { attachTo: document.body, global })
    await flush()
    const close = () => $('.vc-dialog-close') && clean($('.vc-dialog-close').innerHTML)
    expect(close()).toBe('<span class="vc-dialog-close-x"></span>')
    closeIcon.value = <b>icon</b>
    await flush()
    expect(close()).toBe('<b>icon</b>')
    closeIcon.value = 'text'
    await flush()
    expect(close()).toBe('text')
    // The object is all there is, `closeIcon` is not looked at
    closable.value = {}
    await flush()
    expect(close()).toBe('')
    closable.value = { closeIcon: <i>own</i>, disabled: true }
    await flush()
    expect(close()).toBe('<i>own</i>')
    expect(($('.vc-dialog-close') as HTMLButtonElement).disabled).toBe(true)
    closable.value = false
    await flush()
    expect($('.vc-dialog-close')).toBeNull()
    closable.value = true
    closeIcon.value = undefined
    await flush()
    expect(close()).toBe('<span class="vc-dialog-close-x"></span>')
  })

  it('updates title, footer, size and content', async () => {
    const title = shallowRef<any>('a')
    const footer = shallowRef<any>(null)
    const width = shallowRef<any>(100)
    const text = ref('one')
    mount(() => (
      <Dialog visible getContainer={false} title={title.value} footer={footer.value} width={width.value} styles={{ body: { width: `${width.value}px` } }}>
        <input class="field" title={text.value} />
        {text.value}
      </Dialog>
    ), { attachTo: document.body, global })
    await flush()
    const field = $('.field')
    const dialog = $('.vc-dialog')
    expect(dialog.style.width).toBe('100px')
    title.value = <b>b</b>
    footer.value = 'foot'
    width.value = '20'
    text.value = 'two'
    await flush()
    expect($('.vc-dialog-title').innerHTML).toContain('<b>b</b>')
    expect($('.vc-dialog-footer').textContent).toBe('foot')
    expect($('.vc-dialog-body').style.width).toBe('20px')
    expect(dialog.style.width).toBe('20px')
    expect($('.vc-dialog-body').textContent).toBe('two')
    expect(field.title).toBe('two')
    expect($('.field')).toBe(field)
    expect(dialog.getAttribute('aria-labelledby')).toBe($('.vc-dialog-title').id)
    title.value = undefined
    footer.value = undefined
    width.value = undefined
    await flush()
    expect($('.vc-dialog-header')).toBeNull()
    expect($('.vc-dialog-footer')).toBeNull()
    expect(dialog.style.width).toBe('')
    expect(dialog.hasAttribute('aria-labelledby')).toBe(false)
  })

  it('adds and removes the mask and its props', async () => {
    const mask = ref(true)
    const maskProps = shallowRef<any>({ 'data-a': '1' })
    mount(() => <Dialog visible getContainer={false} mask={mask.value} maskProps={maskProps.value} />, { attachTo: document.body, global })
    await flush()
    expect($('.vc-dialog-mask').dataset.a).toBe('1')
    maskProps.value = { 'data-b': '2' }
    await flush()
    expect({ ...$('.vc-dialog-mask').dataset }).toEqual({ b: '2' })
    mask.value = false
    await flush()
    await vi.waitFor(() => expect($('.vc-dialog-mask')).toBeNull())
  })
})

describe('dialog modalRender', () => {
  it('may return the content, a list, text and nothing', async () => {
    const mode = ref('same')
    const modalRender: any = (node: any) => ({ same: node, list: [<h1>before</h1>, node], text: 'text', none: null } as any)[mode.value]
    mount(() => (
      <Dialog visible getContainer={false} title="t" modalRender={modalRender}><i>content</i></Dialog>
    ), { attachTo: document.body, global })
    await flush()
    const content = () => Array.from($('.vc-dialog').children, el => el.className || el.tagName)
    expect(content()).toEqual(['vc-dialog-container'])
    expect($('.vc-dialog-body').innerHTML).toContain('<i>content</i>')
    mode.value = 'list'
    await flush()
    expect(content()).toEqual(['H1', 'vc-dialog-container'])
    mode.value = 'text'
    await flush()
    expect(content()).toEqual([])
    expect($('.vc-dialog').textContent).toBe('text')
    mode.value = 'none'
    await flush()
    expect($('.vc-dialog').textContent).toBe('')
    mode.value = 'same'
    await flush()
    expect(content()).toEqual(['vc-dialog-container'])
    expect($('.vc-dialog-body').innerHTML).toContain('<i>content</i>')
  })

  // In Vapor the content is a DOM node, which cannot be the child of a vnode or cloned. See tests/vapor.
  it.skipIf(isVapor)('can be wrapped and keeps the state of the content', async () => {
    const x = ref(0)
    const text = ref('one')
    const onGone = vi.fn()
    const Child = defineComponent(() => {
      onUnmounted(onGone)
      return () => <input class="field" />
    })
    const shown = ref(true)
    const modalRender = shallowRef<any>((node: any) => <div class="wrap" style={{ left: `${x.value}px` }}>{node}</div>)
    mount(() => shown.value && (
      <Dialog visible getContainer={false} title={text.value} modalRender={modalRender.value}>
        <Child />
        {text.value}
      </Dialog>
    ), { attachTo: document.body, global })
    await flush()
    const field = $('.field')
    expect(field.closest('.wrap')!.parentElement).toBe($('.vc-dialog'))
    x.value = 10
    text.value = 'two'
    await flush()
    expect($('.wrap').style.left).toBe('10px')
    expect($('.vc-dialog-title').textContent).toBe('two')
    expect($('.vc-dialog-body').textContent).toBe('two')
    expect($('.field')).toBe(field)
    // A function that is not the same only updates what it returns
    modalRender.value = (node: any) => <div class="wrap other">{node}</div>
    await flush()
    expect($('.wrap').className).toBe('wrap other')
    expect($('.field')).toBe(field)
    expect(onGone).not.toHaveBeenCalled()
    shown.value = false
    await flush()
    expect(onGone).toHaveBeenCalledTimes(1)
  })

  it.skipIf(isVapor)('gives a vnode that can be read and cloned', async () => {
    const onClick = vi.fn()
    const onMousedown = vi.fn()
    let received: any
    const visible = ref(true)
    mount(() => (
      <Dialog
        visible={visible.value}
        getContainer={false}
        classNames={{ container: 'custom' }}
        modalRender={(node: any) => {
          received = node
          return cloneVNode(node, { 'class': 'cloned', 'style': { color: 'red' }, 'title': 'tip', 'data-a': '1', onClick, onMousedown })
        }}
      >
        content
      </Dialog>
    ), { attachTo: document.body, global })
    await flush()
    expect(received.type).toBe('div')
    expect(received.props.class).toBe('vc-dialog-container custom')
    const container = $('.vc-dialog-container')
    expect(container.className).toBe('vc-dialog-container custom cloned')
    expect(container.style.color).toBe('red')
    expect(container.title).toBe('tip')
    expect(container.dataset.a).toBe('1')
    $('.vc-dialog-body').click()
    $('.vc-dialog-body').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onMousedown).toHaveBeenCalledTimes(1)
    visible.value = false
    await flush()
    visible.value = true
    await flush()
    expect($('.vc-dialog-container')).toBe(container)
  })

  it.skipIf(isVapor)('renders and updates a component that modalRender passes the content to', async () => {
    const Wrapper = defineComponent((_, { slots }) => {
      const count = ref(0)
      return () => <div class="wrap" data-count={count.value} onClick={() => count.value++}>{slots.default?.()}</div>
    })
    const text = ref('one')
    mount(() => (
      <Dialog visible getContainer={false} modalRender={(node: any) => <Wrapper>{node}</Wrapper>}>{text.value}</Dialog>
    ), { attachTo: document.body, global })
    await flush()
    $('.vc-dialog-body').click()
    await flush()
    expect($('.wrap').dataset.count).toBe('1')
    text.value = 'two'
    await flush()
    expect($('.wrap').dataset.count).toBe('1')
    expect($('.vc-dialog-body').textContent).toBe('two')
  })
})
