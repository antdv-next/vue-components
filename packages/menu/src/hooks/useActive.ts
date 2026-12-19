import type { Ref } from 'vue'
import type { MenuHoverEventHandler } from '../interface.ts'
import { computed } from 'vue'
import { useMenuContext } from '../context/MenuContext.tsx'

interface ActiveObj {
  active: Ref<boolean>
  readonly onMouseEnter?: (event: MouseEvent) => void
  readonly onMouseLeave?: (event: MouseEvent) => void
}
export default function useActive(
  eventKey: Ref<string>,
  disabled: Ref<boolean>,
  onMouseEnter?: MenuHoverEventHandler,
  onMouseLeave?: MenuHoverEventHandler,
) {
  const menuContext = useMenuContext()

  const active = computed(() => menuContext?.value?.activeKey === eventKey.value)

  const handleMouseEnter = (domEvent: MouseEvent) => {
    onMouseEnter?.({
      key: eventKey.value,
      domEvent,
    })
    menuContext?.value?.onActive?.(eventKey.value)
  }

  const handleMouseLeave = (domEvent: MouseEvent) => {
    onMouseLeave?.({
      key: eventKey.value,
      domEvent,
    })
    menuContext?.value?.onInactive?.(eventKey.value)
  }

  // Skip when disabled. Getters, so reading them in a render tracks `disabled`
  // without a watcher per item.
  const ret: ActiveObj = {
    active,
    get onMouseEnter() {
      return disabled.value ? undefined : handleMouseEnter
    },
    get onMouseLeave() {
      return disabled.value ? undefined : handleMouseLeave
    },
  }
  return ret
}
