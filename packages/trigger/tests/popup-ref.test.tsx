import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'
import Trigger, { UniqueProvider } from '../src'

// vue 3.5.39 calls function refs without tracking what they read (vuejs/core#14985), later
// versions track again. Hide the reads from the render effect, so every version is covered.
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  const untrackedRefs = new WeakMap<object, (...args: any[]) => void>()
  const createVNode = (type: any, props: any, ...rest: any[]) => {
    const setRef = props?.ref
    if (typeof setRef === 'function') {
      if (!untrackedRefs.has(setRef)) {
        untrackedRefs.set(setRef, (...args) => vue.stop(vue.effect(() => setRef(...args))))
      }
      props = { ...props, ref: untrackedRefs.get(setRef) }
    }
    return (vue.createVNode as any)(type, props, ...rest)
  }
  return { ...vue, createVNode }
})

async function flush() {
  await nextTick()
  vi.runAllTimers()
  await Promise.resolve()
  await nextTick()
  await Promise.resolve()
  await nextTick()
}

const triggerProps = {
  action: 'click',
  popupPlacement: 'top',
  builtinPlacements: {
    top: {
      points: ['bc', 'tc'],
      overflow: { adjustX: 1, adjustY: 1 },
    },
  },
  popup: () => h('div', { class: 'my-popup' }, 'popup content'),
}

// `Transition` stays stubbed: its hooks hand over the popup element as well and would hide a broken ref
describe('trigger popup ref', () => {
  let wrapper: ReturnType<typeof mount> | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    // jsdom has no layout engine, so mock offsetParent to keep targets visible in `isVisible`
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ''
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  const getPopup = () => document.querySelector('.my-popup')?.closest<HTMLElement>('.vc-trigger-popup')

  it('captures the popup element on the first open', async () => {
    const triggerRef = ref<any>(null)
    wrapper = mount({
      setup: () => () => h(Trigger as any, { ...triggerProps, ref: triggerRef }, () => h('button')),
    }, { attachTo: document.body })
    await flush()

    await wrapper.find('button').trigger('click')
    await flush()

    expect(getPopup()).toBeInstanceOf(HTMLDivElement)
    expect(triggerRef.value.popupElement).toBe(getPopup())
  })

  it('aligns the popup on the first open (unique mode)', async () => {
    wrapper = mount({
      setup: () => () => h(UniqueProvider as any, null, () =>
        h(Trigger as any, { ...triggerProps, unique: true }, () => h('button'))),
    }, { attachTo: document.body })
    await flush()

    await wrapper.find('button').trigger('click')
    await flush()

    // The popup is pinned at -1000vw / -1000vh until it is aligned
    expect(getPopup()?.style.left).toMatch(/px$/)
    expect(getPopup()?.style.top).toMatch(/px$/)
  })
})
