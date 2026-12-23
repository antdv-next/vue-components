import type { ComputedRef } from 'vue'
import type { StepItem } from '../interface'
import { computed } from 'vue'

/**
 * `useInfoItem` for Vapor: one object for good, that tracks each field on its own. The data is a
 * new object whenever a status changes. A render function that only reads the content would run
 * again for that, and replace the step that has the focus.
 */
export default function useInfoItem(getData: () => StepItem): () => StepItem {
  const item = computed<Record<PropertyKey, any>>(() => {
    const data = getData()
    return { ...data, content: data.content ?? data.description }
  })
  const fields = new Map<PropertyKey, ComputedRef<any>>()
  const read = (key: PropertyKey) => {
    let field = fields.get(key)
    if (!field)
      fields.set(key, field = computed(() => item.value[key]))
    return field.value
  }

  const proxy = new Proxy({}, {
    get: (_, key) => read(key),
    has: (_, key) => key in item.value,
    ownKeys: () => Reflect.ownKeys(item.value),
    getOwnPropertyDescriptor: (_, key) => key in item.value
      ? { value: read(key), enumerable: true, configurable: true }
      : undefined,
  }) as StepItem
  return () => proxy
}
