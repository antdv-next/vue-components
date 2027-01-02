import type { NotificationAPI } from '../src'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'
import { useNotification } from '../src'

// react-component/notification#428
describe('notification queue', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const flush = async () => {
    await nextTick()
    await nextTick()
  }
  const texts = () =>
    Array.from(document.querySelectorAll('.vc-notification-notice'), node => node.textContent)

  function setup(initVisible = true, initMaxCount?: number) {
    let api!: NotificationAPI
    const visible = ref(initVisible)
    const holderKey = ref(0)
    const config = reactive({ duration: 0, maxCount: initMaxCount })
    // The holder can live in a child, so the hook owner does not update when it mounts
    const Child = defineComponent({
      props: ['holder'],
      setup: (props: any) => () =>
        visible.value ? <div key={holderKey.value}>{props.holder()}</div> : null,
    })
    const wrapper = mount(
      defineComponent(() => {
        const [notificationApi, holder] = useNotification(config)
        api = notificationApi
        return () => <Child holder={holder} />
      }),
      { attachTo: document.body },
    )
    return { wrapper, api, visible, holderKey, config }
  }

  it('flushes queued notifications when the holder mounts later', async () => {
    const { wrapper, api, visible } = setup(false)
    await flush()
    api.open({ key: 'first', description: 'Removed notice' })
    api.close('first')
    api.open({ key: 'second', description: 'Queued notice' })
    await flush()
    expect(texts()).toEqual([])

    visible.value = true
    await flush()
    expect(texts()).toEqual(['Queued notice'])
    wrapper.unmount()
  })

  it('keeps queued notifications when the holder unmounts before they flush', async () => {
    const { wrapper, api, visible } = setup()
    await flush()
    api.open({ description: 'Notice after remount' })
    visible.value = false
    await flush()
    expect(texts()).toEqual([])

    visible.value = true
    await flush()
    expect(texts()).toEqual(['Notice after remount'])
    wrapper.unmount()
  })

  it('keeps a notification batched with a holder key change', async () => {
    const { wrapper, api, holderKey } = setup()
    await flush()
    api.open({ description: 'Notice for the new holder' })
    holderKey.value = 1
    await flush()
    expect(texts()).toEqual(['Notice for the new holder'])
    wrapper.unmount()
  })

  it('uses the new maxCount for a notification batched with the change', async () => {
    const { wrapper, api, config } = setup(true, 1)
    await flush()
    api.open({ key: 'a', description: 'Notice A' })
    await flush()
    config.maxCount = 2
    api.open({ key: 'b', description: 'Notice B' })
    await flush()
    expect(texts()).toEqual(['Notice A', 'Notice B'])
    wrapper.unmount()
  })

  it('runs each queued task once when the holder remounts', async () => {
    const { wrapper, api, visible } = setup()
    await flush()
    api.open({ key: 'a', description: 'Notice A' })
    await flush()
    visible.value = false
    await flush()
    visible.value = true
    await flush()
    expect(texts()).toEqual([])
    wrapper.unmount()
  })
})
