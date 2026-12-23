import { ReactiveEffect } from 'vue'

/** The current value, without following it. */
export default function peek<T>(getter: () => T): T {
  const effect = new ReactiveEffect(getter)
  const value = effect.run()!
  effect.stop()
  return value
}
