import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import Drawer from '../src'

// react-component/drawer#639
describe('drawer push with several children', () => {
  it('keeps the parent pushed until the last open child leaves', async () => {
    const Demo = defineComponent({
      props: { first: Boolean, second: Boolean },
      setup(props) {
        return () => (
          <Drawer open getContainer={false}>
            <Drawer open={props.first} forceRender getContainer={false} />
            {props.second && <Drawer open getContainer={false} />}
          </Drawer>
        )
      },
    })
    const wrapper = mount(Demo, { props: { first: true, second: true } })
    const transform = () =>
      (wrapper.element.querySelector('.vc-drawer-content-wrapper') as HTMLElement).style.transform
    const update = async (first: boolean, second: boolean) => {
      await wrapper.setProps({ first, second })
      await nextTick()
      await nextTick()
    }

    await nextTick()
    await nextTick()
    expect(transform()).toBe('translateX(-180px)')

    await update(false, true)
    expect(transform()).toBe('translateX(-180px)')
    await update(true, true)
    await update(true, false)
    expect(transform()).toBe('translateX(-180px)')

    await update(false, false)
    expect(transform()).toBe('')

    // Reopening still pushes, so closing did not leave the count off balance
    await update(true, false)
    expect(transform()).toBe('translateX(-180px)')

    wrapper.unmount()
  })
})
