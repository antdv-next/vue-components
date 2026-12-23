import type { Ref } from 'vue'
import warning from '@v-c/util/dist/warning'
import * as Vue from 'vue'
import { toRef, useId } from 'vue'
import { useMeasure } from '../context/PathContext'

/** A static `key` never changes. Vue keeps it from `useAttrs`, and has no instance to give for `getCurrentInstance`. */
function getStaticKey(): string | undefined {
  const key = (Vue as any).currentInstance?.rawProps?.key
  return typeof key === 'function' ? key() : key
}

/**
 * `useEventKey` for Vapor, where nobody can read the `key` of a child element. A static one
 * is among what the component was created with, a dynamic one never leaves the template.
 */
export default function useEventKey(props: { eventKey?: string }, name: string): Ref<string | undefined> {
  const id = useId()
  const staticKey = getStaticKey()
  warning(
    (props.eventKey ?? staticKey) != null || !!useMeasure(),
    `${name} should not leave undefined \`key\`. Vapor cannot read a dynamic \`:key\`, so pass it as \`:event-key\` too.`,
  )
  return toRef(() => props.eventKey ?? staticKey ?? `tmp_key-${id}`)
}
