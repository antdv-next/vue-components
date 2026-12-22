import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import TextArea from '../src/TextArea'

describe('textarea props reads', () => {
  it('does not enumerate the reactive props when rendering', async () => {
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
