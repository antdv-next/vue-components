import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import { Notification, NotificationList, Progress, useNotificationProvider } from '../src'

/** Without comments, which stand for what is not rendered. */
function tree(el: Element | null | undefined): any {
  if (!el)
    return el
  const children = Array.from(el.childNodes).filter(node => node.nodeType === 1 || (node.nodeType === 3 && node.textContent))
  return [el.className || el.tagName, ...children.map(node => node.nodeType === 1 ? tree(node as Element) : node.textContent)]
}

const html = (wrapper: { element: Element }) => wrapper.element.innerHTML.replace(/<!--.*?-->/g, '')

const base = { prefixCls: 'n', duration: false } as const

describe('notification structure', () => {
  it('nests the content depending on what is given', async () => {
    const wrapper = mount(Notification, { props: { ...base, title: 'T' } })
    const root = () => tree(wrapper.find('.n-notice').element).slice(1)
    expect(root()).toEqual([['n-notice-title', 'T']])

    await wrapper.setProps({ description: 'D' })
    expect(root()).toEqual([['n-notice-section', ['n-notice-title', 'T'], ['n-notice-description', 'D']]])

    await wrapper.setProps({ icon: 'I', actions: 'A' })
    expect(root()).toEqual([
      ['n-notice-wrapper', ['n-notice-icon', 'I'], ['n-notice-section', ['n-notice-title', 'T'], ['n-notice-description', 'D']]],
      ['n-notice-actions', 'A'],
    ])

    await wrapper.setProps({ title: null })
    expect(root()[0]).toEqual(['n-notice-wrapper', ['n-notice-icon', 'I'], ['n-notice-description', 'D']])

    await wrapper.setProps({ description: undefined })
    expect(root()[0]).toEqual(['n-notice-wrapper', ['n-notice-icon', 'I']])

    await wrapper.setProps({ icon: undefined, actions: '' })
    expect(root()).toEqual([])
  })

  it('keeps empty text, but not empty actions', () => {
    const wrapper = mount(Notification, { props: { ...base, title: '', description: 0, icon: 0, actions: false } })
    expect(tree(wrapper.find('.n-notice').element).slice(1)).toEqual([
      ['n-notice-wrapper', ['n-notice-icon', '0'], ['n-notice-section', ['n-notice-title'], ['n-notice-description', '0']]],
    ])
  })

  it('renders nodes and lists of them', async () => {
    const wrapper = mount(Notification, { props: { ...base, title: <b>1</b>, description: ['a', <i>b</i>] as any } })
    expect(html(wrapper.find('.n-notice-title'))).toBe('<b>1</b>')
    expect(wrapper.find('.n-notice-description').text()).toBe('ab')
    await wrapper.setProps({ title: <b>2</b> })
    expect(html(wrapper.find('.n-notice-title'))).toBe('<b>2</b>')
  })

  it('applies semantic classes and styles to every part', () => {
    const parts = ['wrapper', 'root', 'icon', 'section', 'title', 'description', 'actions', 'close', 'progress']
    const wrapper = mount(Notification, {
      props: {
        ...base,
        duration: 1,
        showProgress: true,
        closable: true,
        icon: 'I',
        title: 'T',
        description: 'D',
        actions: 'A',
        className: 'own',
        classNames: Object.fromEntries(parts.map(part => [part, `c-${part}`])),
        styles: Object.fromEntries(parts.map((part, i) => [part, { zIndex: i + 1 }])),
        style: { color: 'red' },
        class: 'extra',
        stackInThreshold: true,
      } as any,
    })
    parts.forEach((part, i) => {
      const el = wrapper.find(`.c-${part}`).element as HTMLElement
      expect(el.classList.contains(part === 'root' ? 'n-notice' : `n-notice-${part}`)).toBe(true)
      expect(el.style.zIndex).toBe(String(i + 1))
    })
    const root = wrapper.find('.n-notice').element as HTMLElement
    expect(root.className).toBe('n-notice own extra c-root n-notice-closable n-notice-stack-in-threshold')
    expect(root.style.color).toBe('red')
    expect(wrapper.find('progress').attributes('max')).toBe('100')
  })

  it('merges the props of the root element', async () => {
    const onClick = vi.fn()
    const rootClick = vi.fn()
    const wrapper = mount(Notification, {
      props: { ...base, title: 'T', onClick, props: { 'data-testid': 'x', 'class': 'root-class', 'role': 'status', 'onClick': rootClick } },
    })
    const root = wrapper.find('.n-notice')
    expect(root.attributes()).toMatchObject({ 'data-testid': 'x', 'role': 'status', 'data-notification-index': '0' })
    expect(root.classes()).toContain('root-class')
    await root.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(rootClick).toHaveBeenCalledTimes(1)

    // What Vue passes once it has merged two listeners
    const merged = [vi.fn(), vi.fn()]
    await wrapper.setProps({ onClick: merged as any })
    await root.trigger('click')
    merged.forEach(fn => expect(fn).toHaveBeenCalledTimes(1))

    await wrapper.setProps({ role: 'note' })
    expect(root.attributes('role')).toBe('note')
    await wrapper.setProps({ role: undefined, props: undefined })
    expect(root.attributes('role')).toBe('alert')
    expect(root.attributes('data-testid')).toBeUndefined()
  })

  it('keeps the last offset and index while they are omitted', async () => {
    const wrapper = mount(Notification, { props: { ...base, title: 'T' } })
    const root = wrapper.find('.n-notice').element as HTMLElement
    const vars = () => [root.style.getPropertyValue('--notification-index'), root.style.getPropertyValue('--notification-y')]
    expect(vars()).toEqual(['0', ''])
    await wrapper.setProps({ offset: 12, notificationIndex: 2 })
    expect(vars()).toEqual(['2', '12px'])
    expect(root.dataset.notificationIndex).toBe('2')
    await wrapper.setProps({ offset: undefined, notificationIndex: undefined })
    expect(vars()).toEqual(['2', '12px'])
  })

  it('shows a close button with an icon of its own', async () => {
    const wrapper = mount(Notification, { props: { ...base, title: 'T' } })
    const button = () => wrapper.find('.n-notice-close')
    expect(button().exists()).toBe(false)
    await wrapper.setProps({ closable: true })
    expect(button().text()).toBe('×')
    expect(button().attributes('aria-label')).toBe('Close')
    await wrapper.setProps({ closable: { closeIcon: <i>c</i> } })
    expect(html(button())).toBe('<i>c</i>')
    await wrapper.setProps({ closable: { closeIcon: null } })
    expect(button().text()).toBe('')
    await wrapper.setProps({ closable: false })
    expect(button().exists()).toBe(false)
  })

  it('replaces the progress bar', () => {
    const Bar = defineComponent({
      props: ['className', 'percent', 'style'],
      setup: (props: any) => () => h('s', { class: props.className, style: props.style }, props.percent),
    })
    const wrapper = mount(Notification, {
      props: { ...base, duration: 1, showProgress: true, classNames: { progress: 'p' }, components: { progress: Bar as any } },
    })
    expect(wrapper.find('progress').exists()).toBe(false)
    expect(wrapper.find('s').classes()).toEqual(['n-notice-progress', 'p'])
    expect(Number(wrapper.find('s').text())).toBeGreaterThan(90)
  })

  it('exposes its element', () => {
    const notice = ref()
    const wrapper = mount(() => <Notification ref={notice} {...base} title="T" />)
    expect(notice.value.nativeElement).toBe(wrapper.find('.n-notice').element)
  })

  it('renders the default progress bar', async () => {
    const wrapper = mount(Progress, { props: { className: 'p', percent: 20, style: { color: 'red' } } })
    const el = wrapper.find('progress').element as HTMLProgressElement
    expect([el.className, el.value, el.max, el.style.color]).toEqual(['p', 20, 100, 'red'])
    await wrapper.setProps({ percent: 10 })
    expect(el.value).toBe(10)
  })
})

describe('notification list', () => {
  const heights = new WeakMap<Element, number>()

  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })

  /** jsdom has no layout, so the text of a notice stands for its height. */
  function mockSize() {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return heights.get(this) ?? Number(this.textContent)
    })
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
  }

  const notices = () => Array.from(document.querySelectorAll<HTMLElement>('.n-notice'))
  const content = () => document.querySelector<HTMLElement>('.n-list-content')!
  const offsets = () => notices().map(el => `${el.textContent}:${el.style.getPropertyValue('--notification-y')}`)

  it('merges the classes and styles of the list, the context and the notice', () => {
    const Provider = defineComponent((_, { slots }) => {
      useNotificationProvider(computed(() => ({ classNames: { list: 'ctx-list', notice: 'ctx-notice' } })))
      return () => slots.default?.()
    })
    const wrapper = mount(() => (
      <Provider>
        <NotificationList
          prefixCls="n"
          placement="top"
          class="attr"
          className="own"
          style={{ color: 'red' }}
          classNames={{ list: 'c-list', listContent: 'c-content', title: 'c-title' }}
          styles={{ list: { top: '1px' }, listContent: { left: '2px' }, title: { color: 'red', zIndex: 1 } }}
          configList={[{ key: 1, title: 'T', duration: false, class: 'config-class', className: 'config', style: { bottom: '3px' }, classNames: { title: 'i-title' }, styles: { title: { color: 'blue' } } } as any]}
        />
      </Provider>
    ))
    const list = wrapper.find('.n-list').element as HTMLElement
    expect(list.className).toBe('n n-list n-top ctx-list own c-list attr')
    expect([list.style.top, list.style.color]).toEqual(['1px', 'red'])
    const listContent = wrapper.find('.n-list-content').element as HTMLElement
    expect(listContent.className).toBe('n-list-content n-list-content-increase c-content')
    expect(listContent.style.left).toBe('2px')
    const notice = wrapper.find('.n-notice').element as HTMLElement
    // Only the Virtual DOM tests stub the transition
    expect(notice.className.replace(/ v-.*/, '')).toBe('n-notice config-class ctx-notice config')
    expect(notice.style.bottom).toBe('3px')
    const title = wrapper.find('.n-notice-title').element as HTMLElement
    expect(title.className).toBe('n-notice-title c-title i-title')
    expect([title.style.color, title.style.zIndex]).toEqual(['blue', '1'])
  })

  it('positions the notices by their size, and again once it changes', async () => {
    mockSize()
    const configList = shallowRef([{ key: 'a', title: 10 }, { key: 'b', title: 20 }].map(item => ({ ...item, duration: false as const })))
    mount(() => <NotificationList prefixCls="n" placement="top" configList={configList.value} />, { attachTo: document.body })
    await nextTick()
    await nextTick()
    // The newest one is the first
    expect(offsets()).toEqual(['10:20px', '20:0px'])
    expect(content().style.height).toBe('30px')
    expect(content().style.getPropertyValue('--top-notificiation-height')).toBe('20px')
    expect(content().style.getPropertyValue('--top-notificiation-width')).toBe('100px')

    configList.value = [configList.value[0]!, { ...configList.value[1]!, title: 50 }]
    await nextTick()
    await nextTick()
    expect(offsets()).toEqual(['10:50px', '50:0px'])
    expect(content().style.height).toBe('60px')

    configList.value = configList.value.slice(1)
    await nextTick()
    await nextTick()
    expect(content().style.height).toBe('50px')
    expect(content().classList.contains('n-list-content-decrease')).toBe(true)
  })

  it('stacks the notices behind the newest one', async () => {
    mockSize()
    const configList = [1, 2, 3, 4].map(key => ({ key, title: 10, duration: false as const }))
    const wrapper = mount(() => <NotificationList prefixCls="n" placement="top" configList={configList} stack={{ threshold: 2, offset: 5 }} />, { attachTo: document.body })
    await nextTick()
    await nextTick()
    expect(notices().map(el => el.style.getPropertyValue('--notification-y'))).toEqual(['15px', '10px', '5px', '0px'])
    expect(notices().map(el => el.classList.contains('n-notice-stack-in-threshold'))).toEqual([false, false, true, true])
    expect(notices().map(el => el.dataset.notificationIndex)).toEqual(['3', '2', '1', '0'])
    expect(content().style.height).toBe('15px')

    content().dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    expect(wrapper.find('.n-list').classes()).toEqual(expect.arrayContaining(['n-stack', 'n-stack-expanded', 'n-list-hovered']))
    expect(notices().map(el => el.style.getPropertyValue('--notification-y'))).toEqual(['30px', '20px', '10px', '0px'])
  })

  it('calls the callbacks of a notice and its list when it closes', async () => {
    const calls: any[] = []
    const wrapper = mount(NotificationList, {
      props: {
        prefixCls: 'n',
        placement: 'top',
        configList: [{ key: 'a', title: 'T', duration: false, closable: true, onClose: () => calls.push('config') }],
        onNoticeClose: (key: any) => calls.push(key),
      },
    })
    await wrapper.find('.n-notice-close').trigger('click')
    expect(calls).toEqual(['config', 'a'])
  })

  it('animates with the class names of rc-motion', async () => {
    const log: string[] = []
    const motion = vi.fn((placement: string) => ({
      name: `fade-${placement}`,
      onBeforeEnter: () => log.push('before-enter'),
      onAfterLeave: () => log.push('after-leave'),
    }))
    const onAllRemoved = vi.fn(() => log.push('all-removed'))
    const configList = shallowRef([{ key: 'a', title: 'T', duration: false as const }])
    mount(() => <NotificationList prefixCls="n" placement="top" configList={configList.value} motion={motion} onAllRemoved={onAllRemoved} />, { attachTo: document.body, global: { stubs: { 'transition-group': false } } })
    await nextTick()
    expect(motion).toHaveBeenCalledWith('top')
    expect(notices()[0]!.className.split(' ')).toEqual(expect.arrayContaining(['fade-top', 'fade-top-enter', 'fade-top-appear', 'fade-top-enter-start']))
    await vi.waitFor(() => expect(notices()[0]!.className).not.toContain('fade-top'))

    configList.value = []
    await nextTick()
    expect(notices()[0]!.className.split(' ')).toEqual(expect.arrayContaining(['fade-top', 'fade-top-leave', 'fade-top-leave-start']))
    expect(onAllRemoved).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(onAllRemoved).toHaveBeenCalledWith('top'))
    expect(notices()).toHaveLength(0)
    expect(log).toEqual(['before-enter', 'after-leave', 'all-removed'])
  })
})
