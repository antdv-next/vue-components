import type { VueNode } from '@v-c/util/dist/type'
import type { Component, CSSProperties, HTMLAttributes, TransitionGroupProps } from 'vue'
import type { ClosableType } from './hooks/useClosable'

export type { ClosableType }

export type Placement = 'top' | 'topLeft' | 'topRight' | 'bottom' | 'bottomLeft' | 'bottomRight'

export type Key = string | number

export type StackConfig
  = | boolean
    | {
    /**
     * When the notice count exceeds this threshold, notices will be stacked.
     * @default 3
     */
      threshold?: number
      /**
       * Vertical offset applied between stacked notices.
       * @default 8
       */
      offset?: number
    }

// ======================== Progress ========================
export interface NotificationProgressProps {
  className?: string
  style?: CSSProperties
  percent: number
}

// ====================== Notification ======================
export interface NoticeClassNames {
  wrapper?: string
  root?: string
  icon?: string
  section?: string
  title?: string
  description?: string
  actions?: string
  close?: string
  progress?: string
}

export interface NoticeStyles {
  wrapper?: CSSProperties
  root?: CSSProperties
  icon?: CSSProperties
  section?: CSSProperties
  title?: CSSProperties
  description?: CSSProperties
  actions?: CSSProperties
  close?: CSSProperties
  progress?: CSSProperties
}

export interface ComponentsType {
  progress?: Component<NotificationProgressProps>
}

/** A function is part of `VueNode` too, but it has to be named to be accepted at runtime. */
export type NoticeContent = VueNode | (() => VueNode)

export interface NotificationProps {
  // Style
  prefixCls: string
  className?: string
  style?: CSSProperties
  classNames?: NoticeClassNames
  styles?: NoticeStyles
  components?: ComponentsType

  // UI
  title?: NoticeContent
  description?: NoticeContent
  icon?: NoticeContent
  actions?: NoticeContent
  role?: string
  closable?: ClosableType
  offset?: number
  notificationIndex?: number
  stackInThreshold?: boolean
  props?: HTMLAttributes & Record<string, any>

  // Behavior
  duration?: number | false | null
  showProgress?: boolean
  times?: number
  hovering?: boolean
  pauseOnHover?: boolean

  // Function
  onClick?: (e: MouseEvent) => void
  onMouseEnter?: (e: MouseEvent) => void
  onMouseLeave?: (e?: MouseEvent) => void
  /** @deprecated Please use `closable.onClose` instead. */
  onClose?: () => void
}

// ==================== NotificationList ====================
/**
 * Configuration accepted by the public `api.open` call.
 * Mirrors rc-notification@2.0 NotificationListConfig.
 */
export interface NotificationListConfig extends Omit<NotificationProps, 'prefixCls'> {
  key: Key
  placement?: Placement
  times?: number
}

export interface NotificationClassNames extends NoticeClassNames {
  list?: string
  listContent?: string
}

export interface NotificationStyles extends NoticeStyles {
  list?: CSSProperties
  listContent?: CSSProperties
}

export interface NotificationListProps {
  configList?: NotificationListConfig[]
  prefixCls?: string
  placement: Placement
  pauseOnHover?: boolean
  classNames?: NotificationClassNames
  styles?: NotificationStyles
  components?: ComponentsType
  stack?: StackConfig
  motion?: TransitionGroupProps | ((placement: Placement) => TransitionGroupProps)
  className?: string
  style?: CSSProperties
  onNoticeClose?: (key: Key) => void
  onAllRemoved?: (placement: Placement) => void
}

export interface ContentProps {
  listPrefixCls: string
  height: number
  topNoticeHeight?: number
  topNoticeWidth?: number
  className?: string
  style?: CSSProperties
}

// ===================== Notifications ======================
export type Placements = Partial<Record<Placement, NotificationListConfig[]>>

export type InnerOpenConfig = NotificationListConfig & { times?: number }

export interface NotificationsProps {
  prefixCls?: string
  motion?: TransitionGroupProps | ((placement: Placement) => TransitionGroupProps)
  container?: HTMLElement | ShadowRoot
  maxCount?: number
  pauseOnHover?: boolean
  classNames?: NotificationClassNames
  styles?: NotificationStyles
  components?: ComponentsType
  className?: (placement: Placement) => string
  style?: (placement: Placement) => CSSProperties
  onAllRemoved?: VoidFunction
  stack?: StackConfig
  renderNotifications?: (
    node: VueNode,
    info: { prefixCls: string, key: Key },
  ) => VueNode
}

export interface NotificationsRef {
  open: (config: NotificationListConfig) => void
  close: (key: Key) => void
  destroy: () => void
}
