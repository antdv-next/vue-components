import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import useAccessibility from '../src/hooks/useAccessibility'

it('cancels pending autoFocus when closed before raf fires', async () => {
  const trigger = document.createElement('button')
  const overlay = document.createElement('div')
  overlay.tabIndex = -1
  document.body.appendChild(trigger)
  document.body.appendChild(overlay)
  trigger.focus()

  const open = shallowRef(true)
  const wrapper = mount(defineComponent({
    setup() {
      useAccessibility({
        open,
        autoFocus: shallowRef(true),
        triggerRef: shallowRef(trigger),
        overlayRef: shallowRef(overlay),
      })
      return () => null
    },
  }))

  try {
    open.value = false
    await nextTick()

    // Let the raf-based autoFocus (3 frames) elapse
    await new Promise(resolve => setTimeout(resolve, 120))

    expect(document.activeElement).toBe(trigger)
  }
  finally {
    wrapper.unmount()
    trigger.remove()
    overlay.remove()
  }
})

function pressEscapeOn(element: Element) {
  element.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27, bubbles: true } as any))
}

function mountHook(options: { trigger: HTMLElement, overlay: any, onOpenChange: (open: boolean) => void }) {
  return mount(defineComponent({
    setup() {
      useAccessibility({
        open: shallowRef(true),
        triggerRef: shallowRef(options.trigger),
        onOpenChange: options.onOpenChange,
        overlayRef: shallowRef(options.overlay),
      })
      return () => null
    },
  }))
}

// react-component/dropdown#275
it.each([
  [false, false],
  [true, false],
  [false, true],
  [true, true],
])('leaves popup nested menu Escape to its owner (wrapped: %s, contained: %s)', async (wrapped, contained) => {
  const trigger = document.createElement('button')
  const wrapperEl = document.createElement('div')
  const root = document.createElement('ul')
  const submenu = document.createElement('ul')
  const child = document.createElement('li')
  root.setAttribute('role', 'menu')
  submenu.setAttribute('role', 'menu')
  child.tabIndex = -1
  submenu.appendChild(child)
  wrapperEl.appendChild(root)
  document.body.append(trigger, wrapperEl, submenu)
  if (contained) {
    // A prefix ending in -inline does not make a vertical menu inline.
    root.className = 'review-inline review-inline-root review-inline-vertical'
    submenu.className = 'review-inline review-inline-sub review-inline-vertical'
    root.appendChild(submenu)
  }
  const onOpenChange = vi.fn()
  const wrapper = mountHook({
    trigger,
    overlay: wrapped ? wrapperEl : { list: root },
    onOpenChange,
  })
  try {
    child.focus()
    pressEscapeOn(child)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(child)

    pressEscapeOn(root)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.activeElement).toBe(trigger)
  }
  finally {
    wrapper.unmount()
    trigger.remove()
    wrapperEl.remove()
    submenu.remove()
  }
})

it.each([false, true])('closes for an inline nested menu (wrapped: %s)', async (wrapped) => {
  const trigger = document.createElement('button')
  const wrapperEl = document.createElement('div')
  const root = document.createElement('ul')
  const submenu = document.createElement('ul')
  const child = document.createElement('li')
  root.setAttribute('role', 'menu')
  submenu.setAttribute('role', 'menu')
  submenu.className = 'custom-menu-sub custom-menu-inline'
  child.tabIndex = -1
  submenu.appendChild(child)
  root.appendChild(submenu)
  wrapperEl.appendChild(root)
  document.body.append(trigger, wrapperEl)
  const onOpenChange = vi.fn()
  const wrapper = mountHook({
    trigger,
    overlay: wrapped ? wrapperEl : { list: root },
    onOpenChange,
  })
  try {
    child.focus()
    pressEscapeOn(child)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.activeElement).toBe(trigger)
  }
  finally {
    wrapper.unmount()
    trigger.remove()
    wrapperEl.remove()
  }
})

function createMenu(className: string) {
  const menu = document.createElement('ul')
  menu.setAttribute('role', 'menu')
  menu.className = className
  return menu
}

// The trigger sits in an item of a page menu, e.g. a sidebar.
it.each([
  ['root', 'page page-root page-inline', ''],
  ['inline submenu', 'page page-root page-inline', 'page page-sub page-inline'],
  ['popup submenu', 'page page-root page-vertical', 'page page-sub page-vertical'],
])('closes when focus is in the page menu holding the trigger (%s)', (_, rootClass, subClass) => {
  const pageMenu = createMenu(rootClass)
  const host = document.createElement('li')
  const trigger = document.createElement('button')
  const root = createMenu('drop drop-root drop-vertical')
  host.tabIndex = -1
  host.appendChild(trigger)
  if (subClass) {
    const sub = createMenu(subClass)
    sub.appendChild(host)
    pageMenu.appendChild(sub)
  }
  else {
    pageMenu.appendChild(host)
  }
  document.body.append(pageMenu, root)
  const onOpenChange = vi.fn()
  const wrapper = mountHook({ trigger, overlay: { list: root }, onOpenChange })
  try {
    host.focus()
    pressEscapeOn(host)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.activeElement).toBe(trigger)
  }
  finally {
    wrapper.unmount()
    pageMenu.remove()
    root.remove()
  }
})

it('leaves Escape to the menu of a nested popup outside the overlay', () => {
  const trigger = document.createElement('button')
  const root = createMenu('drop drop-root drop-vertical')
  const nested = createMenu('drop drop-root drop-vertical')
  const child = document.createElement('li')
  child.tabIndex = -1
  nested.appendChild(child)
  document.body.append(trigger, root, nested)
  const onOpenChange = vi.fn()
  const wrapper = mountHook({ trigger, overlay: { list: root }, onOpenChange })
  try {
    child.focus()
    pressEscapeOn(child)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(child)
  }
  finally {
    wrapper.unmount()
    trigger.remove()
    root.remove()
    nested.remove()
  }
})
