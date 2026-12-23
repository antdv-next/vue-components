import { describe, expect, it } from 'vitest'
import { effectScope, shallowReactive } from 'vue'
import useControlled from '../../src/hooks/useControlled'

describe('useControlled', () => {
  it('starts with the default, and the prop wins while it is given', () => {
    const props = shallowReactive<{ value?: number }>({ value: undefined })
    effectScope().run(() => {
      const [value, setValue] = useControlled(() => props.value, 1)
      expect(value.value).toBe(1)
      setValue(2)
      expect(value.value).toBe(2)
      props.value = 5
      expect(value.value).toBe(5)
      setValue(6)
      expect(value.value).toBe(5)
      props.value = undefined
      expect(value.value).toBeUndefined()
      setValue(7)
      expect(value.value).toBe(7)
    })
  })
})
