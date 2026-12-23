import { nextTick, shallowRef } from 'vue'

/** What the `target` slot of a trigger gets, see `TriggerSlots`. */
interface TargetSlotProps {
  open: boolean
  bind: Record<string, any>
  setRef: (node: any, key?: PropertyKey, exposed?: any) => void
}

const name = 'aria-describedby'

/**
 * Describes the child in Vapor, where its own description can only be read from the
 * element. A bound attribute replaces that, and takes it along when it is removed.
 */
export default function useDescribedTarget(getDescription: (open: boolean) => string | undefined) {
  const element = shallowRef<Element | null>()
  let own: string | null = null
  /** What is bound, while there is something to add. */
  let applied: string | undefined

  function restoreOwn(target: Element, value: string) {
    nextTick(() => {
      if (!applied && !target.hasAttribute(name))
        target.setAttribute(name, value)
    })
  }

  const getTargetProps = ({ open, bind }: TargetSlotProps) => {
    const description = getDescription(open)
    const target = element.value
    if (!target) {
      return bind
    }
    // A component may have put it on another element than its root
    const current = target.getAttribute(name)
    if (!description) {
      if (own && current === applied)
        restoreOwn(target, own)
      own = null
      applied = undefined
      return bind
    }
    if (current !== (applied ?? null))
      own = current
    applied = [own, description].filter(Boolean).join(' ')
    return { ...bind, [name]: applied }
  }

  const onRoot = ({ setRef }: TargetSlotProps, root: any, key?: PropertyKey, exposed?: any) => {
    // One that replaces it while it is open was created with the binding: `own` stays, as nothing tells
    element.value = root
    setRef(root, key, exposed)
  }

  return { getTargetProps, onRoot }
}
