import type { TextAreaProps } from './interface'
import { toRaw } from 'vue'

/**
 * Copies `keys` in the order they were passed, so the attributes keep it. Listing the
 * reactive `props` for that would track every one. In Vapor there is nothing raw, and it
 * is slow to list them, so there it is the order of `keys`.
 */
export default function assignProps(target: Record<string, any>, props: TextAreaProps, keys: (keyof TextAreaProps)[]) {
  const rawProps = toRaw(props)
  if (rawProps === props) {
    for (const key of keys) {
      if (props[key] !== undefined)
        target[key] = props[key]
    }
    return
  }
  for (const key in rawProps) {
    if (keys.includes(key as keyof TextAreaProps))
      target[key] = props[key as keyof TextAreaProps]
  }
}
