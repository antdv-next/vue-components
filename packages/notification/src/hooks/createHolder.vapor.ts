import type { ShallowRef } from 'vue'
import type { NotificationsProps, NotificationsRef } from '../interface'
// @ts-expect-error `createComponent` is only in Vue 3.6
import { createComponent, onScopeDispose } from 'vue'
import Notifications from '../Notifications.vue'

/** `createHolder` for Vapor, where a function component returns the instance it creates. */
export default function createHolder(getProps: () => NotificationsProps, notificationRef: ShallowRef<NotificationsRef | undefined>) {
  const holder = () => {
    // One getter for each, as an object of props loses a `style` that is a function
    const props = Object.fromEntries(
      Object.keys(getProps()).map(key => [key, () => getProps()[key as keyof NotificationsProps]]),
    )
    const instance = createComponent(Notifications, props)
    const { exposed } = instance
    notificationRef.value = exposed
    onScopeDispose(() => {
      if (notificationRef.value === exposed)
        notificationRef.value = undefined
    })
    return instance
  }
  // A mark for the interop plugin, which takes it for a Virtual DOM component otherwise
  holder.__vapor = true
  return holder
}
