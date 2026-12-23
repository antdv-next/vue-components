import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import Trigger, { UniqueProvider } from '../src'
import { cleanup, fire, getPopups, isShown, mountTrigger, settle, shownText } from './utils'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const placements = { bottom: { points: ['tl', 'bl'] } }
const container = () => document.querySelector<HTMLElement>('.vc-trigger-popup-unique-container')

describe('uniqueProvider', () => {
  function mountTwo(props: Record<string, any> = {}, providerProps: Record<string, any> = {}) {
    const wrapper = mountTrigger(() => (
      <UniqueProvider {...providerProps}>
        {['a', 'b'].map((key, i) => (
          <Trigger
            key={key}
            unique
            action={['hover']}
            mouseEnterDelay={0}
            mouseLeaveDelay={0.1}
            popup={<span>{key}</span>}
            popupPlacement="bottom"
            builtinPlacements={placements}
            {...props}
            {...props[key]}
          >
            <button class={key} ref={(el: any) => el && (el.getBoundingClientRect = () => new DOMRect(i * 100, 10, 50, 20))} />
          </Trigger>
        ))}
      </UniqueProvider>
    ))
    return wrapper
  }

  it('moves one popup between the targets', async () => {
    const wrapper = mountTwo()
    fire(wrapper.find('.a'), 'mouseenter')
    await settle()
    const [popup] = getPopups()
    expect(shownText()).toEqual(['a'])
    expect(popup.classList).toContain('vc-trigger-popup-unique-controlled')
    expect(popup.classList).toContain('vc-trigger-popup-placement-bottom')
    expect(popup.style).toMatchObject({ left: '0px', top: '30px' })
    expect(container()!.style).toMatchObject({ left: '0px', top: '30px' })

    fire(wrapper.find('.a'), 'mouseleave')
    fire(wrapper.find('.b'), 'mouseenter')
    await settle(200)
    expect(getPopups()).toEqual([popup])
    expect(shownText()).toEqual(['b'])
    expect(popup.style.left).toBe('100px')

    fire(wrapper.find('.b'), 'mouseleave')
    await settle(200)
    expect(shownText()).toEqual([])
    expect(container()!.classList).toContain('vc-trigger-popup-unique-container-hidden')
  })

  it('follows the options of the open trigger', async () => {
    const props = reactive<any>({
      popup: 'one',
      uniqueContainerClassName: 'box',
      uniqueContainerStyle: { color: 'red' },
      popupClassName: 'custom',
      arrow: { content: 'x' },
    })
    const wrapper = mountTwo(props)
    fire(wrapper.find('.a'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['xone'])
    expect(getPopups()[0].classList).toContain('custom')
    expect(container()!.className).toContain('vc-trigger-popup-unique-container box vc-trigger-popup-placement-bottom')
    expect(container()!.style.color).toBe('red')

    Object.assign(props, { popup: 'two', uniqueContainerStyle: { color: 'blue' }, arrow: false })
    await settle()
    expect(shownText()).toEqual(['two'])
    expect(container()!.style.color).toBe('blue')
  })

  it('changes the options with postTriggerProps', async () => {
    const wrapper = mountTwo({}, { postTriggerProps: (options: any) => ({ ...options, popup: `${options.target.className}!` }) })
    fire(wrapper.find('.b'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['b!'])
  })

  it('opens controlled triggers, and leaves the others to themselves', async () => {
    const state = reactive({ open: false })
    mountTrigger(() => (
      <UniqueProvider>
        <Trigger unique popupVisible={state.open} popup="shared" mouseLeaveDelay={0}><button /></Trigger>
        <Trigger popupVisible popup="own"><i /></Trigger>
      </UniqueProvider>
    ))
    await settle()
    expect(shownText()).toEqual(['own'])
    state.open = true
    await settle()
    expect(shownText().sort()).toEqual(['own', 'shared'])
    state.open = false
    await settle()
    expect(shownText()).toEqual(['own'])
  })

  it('closes by Escape', async () => {
    const wrapper = mountTwo()
    fire(wrapper.find('.a'), 'mouseenter')
    await settle()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await settle()
    expect(isShown(getPopups()[0])).toBe(false)
  })

  it('does not render its content again for the popup', async () => {
    const content = vi.fn(() => <Trigger unique action={['hover']} mouseEnterDelay={0} popup="popup"><button /></Trigger>)
    const wrapper = mountTrigger(() => <UniqueProvider v-slots={{ default: content }} />)
    const calls = content.mock.calls.length
    fire(wrapper.find('button'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['popup'])
    expect(content).toHaveBeenCalledTimes(calls)
  })
  it('takes the popup slot of the trigger', async () => {
    const state = reactive({ text: 'one' })
    const wrapper = mountTrigger(() => (
      <UniqueProvider>
        {['a', 'b'].map(key => (
          <Trigger key={key} unique action={['hover']}>
            {{ default: () => <button class={key} />, popup: () => <b>{key + state.text}</b> }}
          </Trigger>
        ))}
      </UniqueProvider>
    ))
    fire(wrapper.find('.a'), 'mouseenter')
    await settle()
    expect(shownText()).toEqual(['aone'])
    state.text = 'two'
    await settle()
    expect(shownText()).toEqual(['atwo'])

    fire(wrapper.find('.a'), 'mouseleave')
    fire(wrapper.find('.b'), 'mouseenter')
    await settle(200)
    expect(shownText()).toEqual(['btwo'])
  })
})
