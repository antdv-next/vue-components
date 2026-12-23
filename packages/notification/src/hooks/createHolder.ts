import type { ShallowRef } from 'vue'
import type { NotificationsProps, NotificationsRef } from '../interface'
import { h } from 'vue'
import Notifications from '../Notifications.vue'

/**
 * The context holder of `useNotification`: a component, or a function to call while
 * rendering. Vapor uses `createHolder.vapor.ts` in its place.
 */
export default function createHolder(getProps: () => NotificationsProps, notificationRef: ShallowRef<NotificationsRef | undefined>): () => any {
  return () => h(Notifications, { ...getProps(), ref: notificationRef as any })
}
