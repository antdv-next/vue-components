import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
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
