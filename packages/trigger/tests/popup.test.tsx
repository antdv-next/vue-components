import { useFocusBoundaryProvider } from '@v-c/util/dist/Dom/focusBoundary'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, inject, provide, reactive, ref, shallowRef, Teleport } from 'vue'
import Trigger, { generateTrigger, UniqueProvider } from '../src'
import Popup from '../src/Popup'
import { getPortal, withPortal } from '../src/portal'
import UniqueContainer from '../src/UniqueProvider/UniqueContainer.vue'
import { cleanup, fire, getPopups, isShown, mountTrigger, settle, shownText } from './utils'

const isVapor = !!(Trigger as any).__vapor

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('popup content', () => {
  const Counter = defineComponent({
    props: { label: String },
    setup(props) {
      const count = ref(0)
      return () => <b onClick={() => count.value++}>{`${props.label}${count.value}`}</b>
    },
  })

  it.each([
    ['text', 'text', 'text'],
    ['a number', 0, '0'],
    ['a function', () => 'text', 'text'],
    ['a node', <i>node</i>, 'node'],
    ['an array', [<i>a</i>, 'b', 1], 'ab1'],
    ['nothing', undefined, ''],
  ])('renders %s', async (_, popup, text) => {
    mountTrigger(() => <Trigger popupVisible popup={popup as any}><button /></Trigger>)
    await settle()
    expect(shownText()).toEqual([text])
  })

  it('changes from one kind to another', async () => {
    const popup = shallowRef<any>('text')
    mountTrigger(() => <Trigger popupVisible popup={popup.value}><button /></Trigger>)
    await settle()
    for (const [next, text] of [[<Counter label="c" />, 'c0'], ['again', 'again'], [() => <i>i</i>, 'i'], [null, ''], [[<i>1</i>, 2], '12']]) {
      popup.value = next
      await settle()
      expect(shownText()).toEqual([text])
    }
  })

  it('updates and keeps the state of a component', async () => {
    const state = reactive({ label: 'a' })
    mountTrigger(() => <Trigger popupVisible popup={<Counter label={state.label} />}><button /></Trigger>)
    await settle()
    fire(document.querySelector('b')!, 'click')
    await settle()
    expect(shownText()).toEqual(['a1'])
    state.label = 'b'
    await settle()
    expect(shownText()).toEqual(['b1'])
  })

  it('follows what a function reads', async () => {
    const state = reactive({ label: 'a' })
    mountTrigger(() => <Trigger popupVisible popup={() => state.label}><button /></Trigger>)
    await settle()
    state.label = 'b'
    await settle()
    expect(shownText()).toEqual(['b'])
  })

  it('gets what an ancestor provides', async () => {
    const Consumer = defineComponent(() => {
      const value = inject('key', 'none')
      return () => <i>{value}</i>
    })
    const Host = defineComponent(() => {
      provide('key', 'provided')
      return () => <Trigger popupVisible popup={<Consumer />}><button /></Trigger>
    })
    mountTrigger(Host)
    await settle()
    expect(shownText()).toEqual(['provided'])
  })
})

describe('popup element', () => {
  const placements = { bottom: { points: ['tl', 'bl'], offset: [0, 4] }, top: { points: ['bl', 'tl'] } }

  it('has the given class, style and place', async () => {
    const props = reactive<any>({ popupPlacement: 'bottom', popupClassName: 'custom', popupStyle: { color: 'red' }, zIndex: 9 })
    const wrapper = mountTrigger(() => (
      <Trigger
        popupVisible
        popup="popup"
        prefixCls="x"
        builtinPlacements={placements}
        getPopupClassNameFromAlign={(align: any) => `from-${align.points[0]}`}
        {...props}
      >
        <button />
      </Trigger>
    ))
    wrapper.find('button').element.getBoundingClientRect = () => new DOMRect(10, 20, 30, 40)
    await settle()
    const [popup] = getPopups('x')
    expect(popup.className.trim()).toBe('x custom x-placement-bottom from-tl')
    expect(popup.style).toMatchObject({ color: 'red', zIndex: '9', left: '10px', top: '64px', boxSizing: 'border-box' })
    expect(popup.style.getPropertyValue('--arrow-x')).toBeTruthy()

    Object.assign(props, { popupPlacement: 'top', popupStyle: { color: 'blue' }, popupClassName: undefined })
    await settle()
    expect(popup.className.trim()).toBe('x x-placement-top from-bl')
    expect(popup.style).toMatchObject({ color: 'blue', top: '20px' })
  })

  it('is aligned by popupAlign, also when it changes', async () => {
    const props = reactive<any>({ popupAlign: { points: ['tl', 'tl'], offset: [5, 6] } })
    const onPopupAlign = vi.fn()
    const wrapper = mountTrigger(() => <Trigger popupVisible popup="popup" onPopupAlign={onPopupAlign} {...props}><button /></Trigger>)
    wrapper.find('button').element.getBoundingClientRect = () => new DOMRect(10, 20, 30, 40)
    await settle()
    const [popup] = getPopups()
    expect(popup.style).toMatchObject({ left: '15px', top: '26px' })
    expect(onPopupAlign).toHaveBeenLastCalledWith(popup, expect.objectContaining({ points: ['tl', 'tl'] }))
    props.popupAlign = { points: ['tl', 'tl'], offset: [7, 8] }
    await settle()
    expect(popup.style).toMatchObject({ left: '17px', top: '28px' })
  })

  it('takes the size of the target', async () => {
    const props = reactive<any>({ stretch: 'width' })
    const wrapper = mountTrigger(() => <Trigger action={['click']} popup="popup" {...props}><button /></Trigger>)
    wrapper.find('button').element.getBoundingClientRect = () => new DOMRect(0, 0, 30, 40)
    fire(wrapper.find('button'), 'click')
    await settle()
    const [popup] = getPopups()
    expect(popup.style.width).toBe('30px')
    props.stretch = 'minWidth minHeight'
    await settle()
    expect(popup.style).toMatchObject({ width: '', minWidth: '30px', minHeight: '40px' })
  })

  it('has an arrow', async () => {
    const props = reactive<any>({ arrow: true, popupPlacement: 'bottom' })
    mountTrigger(() => <Trigger popupVisible popup="popup" builtinPlacements={placements} {...props}><button /></Trigger>)
    await settle()
    const arrow = () => document.querySelector<HTMLElement>('.vc-trigger-popup-arrow')
    expect(arrow()!.style).toMatchObject({ position: 'absolute', top: '0px', left: '0px' })
    expect(getPopups()[0].firstElementChild).toBe(arrow())

    props.arrow = { className: 'own', style: { color: 'red' }, content: <i>content</i> }
    await settle()
    expect(arrow()!.className).toBe('vc-trigger-popup-arrow own')
    expect(arrow()!.style.color).toBe('red')
    expect(arrow()!.innerHTML).toContain('<i>content</i>')
    props.popupPlacement = 'top'
    await settle()
    expect(arrow()!.style).toMatchObject({ top: '', bottom: '0px' })

    props.arrow = false
    await settle()
    expect(arrow()).toBeNull()
  })

  it('is placed by the caller on mobile', async () => {
    const mobile = { mask: true }
    mountTrigger(() => <Trigger popupVisible popup="popup" mobile={mobile} popupPlacement="bottom" builtinPlacements={placements}><button /></Trigger>)
    await settle()
    const [popup] = getPopups()
    expect(popup.className.trim()).toBe('vc-trigger-popup vc-trigger-popup-mobile')
    expect(popup.style.left).toBe('')
    expect(document.querySelector('.vc-trigger-popup-mask')!.className).toBe('vc-trigger-popup-mask vc-trigger-popup-mask-mobile')
  })

  it('is there before it opens with forceRender', async () => {
    const state = reactive({ open: false })
    mountTrigger(() => <Trigger forceRender popupVisible={state.open} popup="popup"><button /></Trigger>)
    await settle()
    expect(getPopups()).toHaveLength(1)
    expect(getPopups()[0].textContent).toBe('popup')
    expect(shownText()).toEqual([])
    state.open = true
    await settle()
    expect(shownText()).toEqual(['popup'])
  })

  it('is removed on close with autoDestroy', async () => {
    const state = reactive({ open: true })
    mountTrigger(() => <Trigger autoDestroy popupVisible={state.open} popup="popup"><button /></Trigger>)
    await settle()
    const [popup] = getPopups()
    state.open = false
    await settle()
    expect(getPopups()).toHaveLength(0)
    state.open = true
    await settle()
    expect(shownText()).toEqual(['popup'])
    expect(getPopups()[0]).not.toBe(popup)
  })

  it('goes with the trigger', async () => {
    const wrapper = mountTrigger(() => <Trigger popupVisible popup="popup"><button /></Trigger>)
    await settle()
    wrapper.unmount()
    await settle()
    expect(getPopups()).toHaveLength(0)
  })

  it('is rendered into getPopupContainer', async () => {
    const getPopupContainer = vi.fn((node: HTMLElement) => node.parentElement!)
    const wrapper = mountTrigger(() => (
      <section><Trigger popupVisible popup="popup" getPopupContainer={getPopupContainer}><button /></Trigger></section>
    ))
    await settle()
    expect(getPopupContainer).toHaveBeenCalledWith(wrapper.find('button').element)
    expect(getPopups()[0].parentElement).toBe(wrapper.find('section').element)
  })

  it('stays next to the target without a container', async () => {
    const wrapper = mountTrigger(() => (
      <section><Trigger popupVisible popup="popup" getPopupContainer={false}><button /></Trigger></section>
    ))
    await settle()
    expect(getPopups()[0].parentElement).toBe(wrapper.find('section').element)
    expect(wrapper.find('button').element.compareDocumentPosition(getPopups()[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('registers itself with a focus boundary while it is open', async () => {
    const unregister = vi.fn()
    const registerAllowedElement = vi.fn(() => unregister)
    const state = reactive({ open: true })
    const Boundary = defineComponent((_, { slots }) => {
      useFocusBoundaryProvider({ registerAllowedElement })
      return () => slots.default?.()
    })
    mountTrigger(() => <Boundary><Trigger popupVisible={state.open} popup="popup"><button /></Trigger></Boundary>)
    await settle()
    expect(registerAllowedElement).toHaveBeenLastCalledWith(getPopups()[0])
    state.open = false
    await settle()
    expect(unregister).toHaveBeenCalledTimes(registerAllowedElement.mock.calls.length)
  })

  it('can use another portal', async () => {
    const MyPortal = defineComponent((_, { slots }) => () => <section class="my-portal">{slots.default?.()}</section>)
    const MyTrigger = generateTrigger(MyPortal)
    mountTrigger(() => [
      <MyTrigger popupVisible popup="mine"><button /></MyTrigger>,
      <Trigger popupVisible popup="default"><button /></Trigger>,
    ])
    await settle()
    expect(shownText().sort()).toEqual(['default', 'mine'])
    expect(document.querySelector('.my-portal')!.textContent).toBe('mine')
  })

  it('keeps its portal from the triggers in its target', () => {
    const portal = {}
    withPortal(portal, () => {
      expect(getPortal()).toBe(portal)
      // The setup of a trigger in the target. A build has the template in `setup`, unlike the
      // tests, so in Vapor it runs before the one of the outer trigger returns
      expect(getPortal()).toBeUndefined()
      withPortal(undefined, () => expect(getPortal()).toBeUndefined())
    })
    expect(getPortal()).toBeUndefined()
  })
})

describe('motion', () => {
  it.each([false, true])('reports the end of each motion once, forceRender: %s', async (forceRender) => {
    const afterOpenChange = vi.fn()
    const state = reactive({ open: false })
    mountTrigger(() => (
      <Trigger popupVisible={state.open} forceRender={forceRender} popup="popup" afterOpenChange={afterOpenChange}>
        <button />
      </Trigger>
    ))
    await settle(200)
    expect(afterOpenChange).not.toHaveBeenCalled()
    for (const open of [true, false, true]) {
      afterOpenChange.mockClear()
      state.open = open
      await settle(200)
      expect(afterOpenChange.mock.calls).toEqual([[open]])
    }
  })

  // The compiler adds it to a `<Transition>` around `v-show`, but the one of the Virtual DOM
  // does so in development only. Without it a build runs the enter hooks twice.
  it.runIf(!isVapor)('is marked as persisted without the help of the compiler', async () => {
    const wrapper = mountTrigger(() => (
      <UniqueProvider>
        <Trigger popupVisible unique popup="popup"><button /></Trigger>
      </UniqueProvider>
    ))
    await settle()
    for (const component of [Popup, UniqueContainer])
      expect((wrapper.findComponent(component as any).vm.$ as any).setupState.mergedTransitionProps.persisted).toBe(true)
  })

  it('runs the hooks of both directions, aligned from the start', async () => {
    const log: string[] = []
    const pending: (() => void)[] = []
    const popupMotion: any = {
      name: 'fade',
      css: false,
      onBeforeEnter: () => log.push('beforeEnter'),
      onEnter: (el: HTMLElement, done: () => void) => {
        log.push(`enter ${el.isConnected}`)
        pending.push(done)
      },
      onAfterEnter: () => log.push('afterEnter'),
      onLeave: (_: Element, done: () => void) => {
        log.push('leave')
        pending.push(done)
      },
      onAfterLeave: () => log.push('afterLeave'),
    }
    const afterOpenChange = vi.fn((open: boolean) => log.push(`after ${open}`))
    const state = reactive({ open: false })
    const wrapper = mountTrigger(() => (
      <Trigger popupVisible={state.open} popup="popup" popupMotion={popupMotion} popupAlign={{ points: ['tl', 'bl'] }} afterOpenChange={afterOpenChange}>
        <button />
      </Trigger>
    ))
    wrapper.find('button').element.getBoundingClientRect = () => new DOMRect(10, 20, 30, 40)

    state.open = true
    await settle()
    expect([...new Set(log)]).toEqual(['beforeEnter', 'enter true'])
    expect(getPopups()[0].style.top).toBe('60px')
    pending.splice(0).forEach(done => done())
    await settle()
    expect([...new Set(log)]).toEqual(['beforeEnter', 'enter true', 'afterEnter', 'after true'])

    log.length = 0
    state.open = false
    await settle()
    expect(log).toEqual(['leave'])
    expect(isShown(getPopups()[0])).toBe(true)
    expect(getPopups()[0].style.pointerEvents).toBe('none')
    pending.splice(0).forEach(done => done())
    await settle()
    expect(log).toEqual(['leave', 'afterLeave', 'after false'])
    expect(isShown(getPopups()[0])).toBe(false)

    // Not an appear any more
    log.length = 0
    state.open = true
    await settle()
    pending.splice(0).forEach(done => done())
    await settle()
    expect(log).toEqual(['beforeEnter', 'enter true', 'afterEnter', 'after true'])
  })

  it('animates the mask', async () => {
    const log: string[] = []
    const hook = (name: string) => (_: Element, done: () => void) => {
      log.push(name)
      done()
    }
    const state = reactive({ open: false })
    mountTrigger(() => (
      <Trigger popupVisible={state.open} popup="popup" mask zIndex={7} maskMotion={{ name: 'fade', css: false, onEnter: hook('enter'), onLeave: hook('leave') } as any}>
        <button />
      </Trigger>
    ))
    state.open = true
    await settle()
    const mask = document.querySelector<HTMLElement>('.vc-trigger-popup-mask')!
    expect(mask.style.zIndex).toBe('7')
    state.open = false
    await settle()
    expect(document.querySelector('.vc-trigger-popup-mask')).toBeNull()
    expect(log).toEqual(['enter', 'leave'])
  })

  it('uses the motion that is set along with opening or closing', async () => {
    const log: string[] = []
    const hook = (name: string) => (_: Element, done: () => void) => {
      log.push(name)
      done()
    }
    const motion = (name: string): any => ({
      name,
      css: false,
      onEnter: hook(`enter ${name}`),
      onLeave: hook(`leave ${name}`),
    })
    const state = reactive({ open: false, popup: motion('p0'), mask: motion('m0') })
    mountTrigger(() => (
      <Trigger popupVisible={state.open} forceRender popup="popup" mask popupMotion={state.popup} maskMotion={state.mask}>
        <button />
      </Trigger>
    ))
    await settle()
    for (let i = 1; i < 5; i++) {
      log.length = 0
      state.popup = motion(`p${i}`)
      state.mask = motion(`m${i}`)
      state.open = !state.open
      await settle()
      const type = state.open ? 'enter' : 'leave'
      expect(log.sort()).toEqual([`${type} m${i}`, `${type} p${i}`])
      expect(isShown(getPopups()[0])).toBe(state.open)
    }
    expect(document.querySelector('.vc-trigger-popup-mask')).toBeNull()
  })
})

describe('target', () => {
  it('is exposed with the popup', async () => {
    const trigger = shallowRef()
    const wrapper = mountTrigger(() => <Trigger ref={trigger} action={['click']} popup="popup"><button /></Trigger>)
    expect(trigger.value.nativeElement).toBe(wrapper.find('button').element)
    expect(trigger.value.popupElement).toBeNull()
    fire(wrapper.find('button'), 'click')
    await settle()
    expect(trigger.value.popupElement).toBe(getPopups()[0])
    expect(() => trigger.value.forceAlign()).not.toThrow()
  })

  it('follows another child', async () => {
    const trigger = shallowRef()
    const state = reactive({ tag: 'button' })
    const wrapper = mountTrigger(() => (
      <Trigger ref={trigger} action={['click']} popup="popup">{h(state.tag, { key: state.tag, class: 'target' })}</Trigger>
    ))
    state.tag = 'i'
    await settle()
    expect(trigger.value.nativeElement).toBe(wrapper.find('i').element)
    fire(wrapper.find('i'), 'click')
    await settle()
    expect(shownText()).toEqual(['popup'])
  })

  it('moves with the trigger after it was replaced', async () => {
    const state = reactive({ tag: 'button', order: ['a', 'b'] })
    const wrapper = mountTrigger(() => (
      <section>
        {state.order.map(key => <Trigger key={key} popup="popup">{h(state.tag, { id: key })}</Trigger>)}
      </section>
    ))
    state.tag = 'i'
    await settle()
    state.order = ['b', 'a']
    await settle()
    expect([...wrapper.element.children].map(el => `${el.localName} ${el.id}`)).toEqual(['i b', 'i a'])
  })

  it('is the element that a component exposes', async () => {
    const trigger = shallowRef()
    const Field = defineComponent({
      inheritAttrs: false,
      setup(_, { attrs, expose }) {
        const input = shallowRef()
        expose({ nativeElement: input })
        return () => <div class="field"><input ref={input} {...attrs} /></div>
      },
    })
    const wrapper = mountTrigger(() => <Trigger ref={trigger} action={['focus']} popup="popup"><Field /></Trigger>)
    await settle()
    expect(trigger.value.nativeElement).toBe(wrapper.find('input').element)
    wrapper.find('input').element.dispatchEvent(new FocusEvent('focus'))
    await settle()
    expect(shownText()).toEqual(['popup'])
  })

  // What Tour does
  // Vapor does not report a component without a root node, use the slot below there
  it.runIf(!isVapor)('may be rendered elsewhere, or come later', async () => {
    const trigger = shallowRef()
    const dom = shallowRef<HTMLElement>()
    const fallback = document.body.appendChild(document.createElement('p'))
    const Placeholder = defineComponent({
      inheritAttrs: false,
      props: { open: Boolean },
      setup(props, { expose }) {
        expose({ __$el: computed(() => dom.value ?? fallback) })
        return () => <Teleport to="body">{props.open && <em ref={dom} />}</Teleport>
      },
    })
    const state = reactive({ open: false })
    mountTrigger(() => <Trigger ref={trigger} popupVisible popup="popup"><Placeholder open={state.open} /></Trigger>)
    await settle()
    expect(trigger.value.nativeElement).toBe(fallback)
    expect(shownText()).toEqual(['popup'])
    state.open = true
    await settle()
    expect(trigger.value.nativeElement).toBe(document.querySelector('em'))
  })
  it('can be set by the target slot', async () => {
    const trigger = shallowRef()
    const state = reactive({ place: 'first' })
    const onOpenChange = vi.fn()
    mountTrigger(() => (
      <Trigger ref={trigger} action={['click']} popup="popup" onOpenChange={onOpenChange}>
        {{
          target: ({ open, bind, setRef }: any) => (
            <Teleport to="body">
              <em key={state.place} ref={setRef} class={`${state.place} ${open}`} {...bind} />
            </Teleport>
          ),
        }}
      </Trigger>
    ))
    await settle()
    expect(trigger.value.nativeElement).toBe(document.querySelector('em.first.false'))
    expect(shownText()).toEqual([])

    await fire(document.querySelector('em')!, 'click')
    expect(onOpenChange.mock.calls).toEqual([[true]])
    expect(shownText()).toEqual(['popup'])
    expect(document.querySelector('em')!.className).toBe('first true')

    state.place = 'second'
    await settle()
    expect(trigger.value.nativeElement).toBe(document.querySelector('em.second'))
    expect(shownText()).toEqual(['popup'])
  })
})

describe('popup slot', () => {
  it('renders the content and keeps it up to date', async () => {
    const state = reactive({ text: 'one', slot: true })
    mountTrigger(() => h(Trigger, { popupVisible: true, popup: 'prop' }, {
      default: () => <button />,
      ...(state.slot && { popup: () => <b>{state.text}</b> }),
    }))
    await settle()
    expect(shownText()).toEqual(['one'])
    state.text = 'two'
    await settle()
    expect(shownText()).toEqual(['two'])
    // The prop is what is left without the slot
    state.slot = false
    await settle()
    expect(shownText()).toEqual(['prop'])
    state.slot = true
    await settle()
    expect(shownText()).toEqual(['two'])
  })

  it('keeps the state of the content when the popup is aligned or opened again', async () => {
    const setup = vi.fn()
    const Content = defineComponent(() => {
      setup()
      return () => <input />
    })
    const trigger = shallowRef()
    const state = reactive({ open: true })
    mountTrigger(() => (
      <Trigger ref={trigger} popupVisible={state.open}>
        {{ default: () => <button />, popup: () => <Content /> }}
      </Trigger>
    ))
    await settle()
    const input = document.querySelector('input')!
    input.value = 'typed'
    trigger.value.forceAlign()
    await settle()
    state.open = false
    await settle()
    state.open = true
    await settle()
    expect(document.querySelector('input')).toBe(input)
    expect(setup).toHaveBeenCalledTimes(1)
  })
})

describe('content that is not reactive', () => {
  // Vapor renders what is reactive again and nothing else, call `forceAlign` there
  it.runIf(!isVapor)('is read again when the parent renders', async () => {
    let text = 'one'
    const popup = () => text
    const state = reactive({ count: 0 })
    mountTrigger(() => <Trigger popupVisible popup={popup}><button data-count={state.count} /></Trigger>)
    await settle()
    expect(shownText()).toEqual(['one'])
    text = 'two'
    state.count += 1
    await settle()
    expect(shownText()).toEqual(['two'])
  })
})
