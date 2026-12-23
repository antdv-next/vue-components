import type { EffectScope } from 'vue'
import { effectScope, queuePostFlushCb } from 'vue'

/**
 * `useRenderCall` for Vapor, where a function creates components, which somebody has to own.
 * They are disposed of once the result of the next call has taken their place.
 */
export default function useRenderCall(): <T>(run: () => T) => T {
  const owner = effectScope()
  let current: EffectScope | undefined

  return (run) => {
    const last = current
    current = owner.run(() => effectScope())!
    if (last)
      queuePostFlushCb(() => last.stop())
    return current.run(run) as any
  }
}
