import { toRaw } from 'vue'

/**
 * `props` as the value of a context, with some of them replaced. It always is the same
 * object that reads them on demand, so a consumer only updates with what it uses.
 *
 * To list or spread it leaves out what is `undefined`, see `pickDefined`.
 */
export function createPropsContext<T extends object>(props: object, overrides: Record<string, () => any>): T {
  const isOverridden = (key: PropertyKey) => Object.prototype.hasOwnProperty.call(overrides, key)
  const read = (key: PropertyKey) => {
    if (isOverridden(key))
      return overrides[key as string]()
    // Vue asks its flags of any object, and the ones of `props` are not those of this one
    return typeof key === 'string' && !key.startsWith('__v_') ? (props as any)[key] : undefined
  }
  const has = (key: PropertyKey) => isOverridden(key) || key in props

  return new Proxy({} as T, {
    get: (_, key) => read(key),
    has: (_, key) => has(key),
    ownKeys: () => [...new Set([...Object.keys(toRaw(props)), ...Object.keys(overrides)])],
    getOwnPropertyDescriptor(_, key) {
      const value = has(key) ? read(key) : undefined
      return value === undefined ? undefined : { value, configurable: true, enumerable: true, writable: true }
    },
  })
}
