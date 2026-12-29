import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Drawer from '../src'

// react-component/drawer#638
describe('drawer resize document', () => {
  it('tracks a resize in the document containing the drawer', async () => {
    const frame = document.createElement('iframe')
    document.body.appendChild(frame)
    const doc = frame.contentDocument!
    const onResize = vi.fn()
    const onResizeEnd = vi.fn()
    const wrapper = mount(Drawer, {
      attachTo: doc.body,
      props: {
        open: true,
        getContainer: false,
        placement: 'right',
        defaultSize: 200,
        resizable: { onResize, onResizeEnd },
      },
    })
    const fire = (target: EventTarget, type: string, clientX = 0) =>
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX }))

    try {
      await nextTick()
      await nextTick()
      fire(doc.querySelector('.vc-drawer-resizable-dragger')!, 'mousedown', 200)
      await nextTick()

      fire(document, 'mousemove', 250)
      fire(document, 'mouseup')
      expect(onResize).not.toHaveBeenCalled()
      expect(onResizeEnd).not.toHaveBeenCalled()

      fire(doc, 'mousemove', 225)
      expect(onResize).toHaveBeenCalledWith(175)
      fire(doc, 'mouseup')
      expect(onResizeEnd).toHaveBeenCalledTimes(1)
      await nextTick()

      fire(doc, 'mousemove', 240)
      expect(onResize).toHaveBeenCalledTimes(1)
    }
    finally {
      wrapper.unmount()
      frame.remove()
    }
  })
})
