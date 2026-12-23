import useNotification from './hooks/useNotification'
import Notification from './Notification.vue'
import NotificationList from './NotificationList/index.vue'
import { useNotificationContext, useNotificationProvider } from './NotificationProvider'
import Progress from './Progress.vue'

export type { ParsedClosableConfig } from './hooks/useClosable'
export type { NotificationAPI, NotificationConfig } from './hooks/useNotification'
export type {
  ClosableType,
  ComponentsType,
  Key,
  NoticeClassNames,
  NoticeStyles,
  NotificationClassNames,
  NotificationListConfig,
  NotificationListProps,
  NotificationProgressProps,
  NotificationProps,
  NotificationStyles,
  Placement,
  StackConfig,
} from './interface'

export {
  Notification,
  NotificationList,
  Progress,
  useNotification,
  useNotificationContext,
  useNotificationProvider,
}
