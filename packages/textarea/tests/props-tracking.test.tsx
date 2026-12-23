import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import TextArea from '../src'

describe('textarea props reads', () => {
  // Vapor has no render function to track
  it.runIf(!(TextArea as any).__vapor)('does not enumerate the reactive props when rendering', async () => {
    const tracked: string[] = []
    const value = ref('a')
    const wrapper = mount(() => <TextArea value={value.value} allowClear />, {
      global: {
        mixins: [{ renderTracked: (e: any) => { tracked.push(e.type) } }],
      },
    })
    tracked.length = 0
    value.value = 'b'
    await nextTick()
    expect(wrapper.find('textarea').element.value).toBe('b')
    expect(tracked.length).toBeGreaterThan(0)
    expect(tracked).not.toContain('iterate')
  })

  // Vapor has no jobs that render a component
  it.runIf(!(TextArea as any).__vapor)('does not queue the input around the textarea a second time', async () => {
    const triggered: string[] = []
    const value = ref('a')
    const wrapper = mount(() => <TextArea value={value.value} suffix="s" showCount allowClear />, {
      global: {
        mixins: [{
          renderTriggered(this: any, e: any) {
            // Props and attributes come from the parent, which renders the component along with itself
            if (e.type !== 'set')
              triggered.push(this.$options.name)
          },
        }],
      },
    })
    value.value = 'bcd'
    await nextTick()
    expect(wrapper.find('textarea').element.value).toBe('bcd')
    expect(wrapper.find('.vc-textarea-data-count').text()).toBe('3')
    expect(triggered).toContain('TextArea')
    expect(triggered).not.toContain('BaseInput')
  })

  it.each([false, true])('updates native attributes that only the rest props carry, allowClear=%s', async (allowClear) => {
    const placeholder = ref<string | undefined>('first')
    const wrapper = mount(() => (
      <TextArea placeholder={placeholder.value} rows={placeholder.value === 'first' ? 2 : 4} allowClear={allowClear} />
    ))
    const textarea = wrapper.find('textarea')
    expect(textarea.attributes()).toMatchObject({ placeholder: 'first', rows: '2' })

    placeholder.value = 'second'
    await nextTick()
    expect(textarea.attributes()).toMatchObject({ placeholder: 'second', rows: '4' })

    placeholder.value = undefined
    await nextTick()
    expect(textarea.attributes('placeholder')).toBeUndefined()
  })
})
