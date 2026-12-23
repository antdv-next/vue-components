<script setup lang="ts">
import type { Ref, TransitionGroupProps } from 'vue'
import type {
  Key,
  NoticeClassNames,
  NotificationClassNames,
  NotificationListConfig,
  NotificationListProps,
  NotificationStyles,
} from '../interface'
import type { NotificationContextProps } from '../NotificationProvider'
import { clsx } from '@v-c/util'
import { createElementRef } from '@v-c/util/dist/vnode'
import { unrefElement } from '@v-c/util/dist/vueuse/unref-element'
import { computed, ref, shallowRef, toRef, useAttrs, watch, watchEffect } from 'vue'
import useListPosition from '../hooks/useListPosition'
import useStack from '../hooks/useStack'
import Notification from '../Notification.vue'
import { useNotificationContext } from '../NotificationProvider'
import Content from './Content.vue'

defineOptions({ name: 'NotificationList', inheritAttrs: false })

const props = withDefaults(defineProps<NotificationListProps>(), {
  prefixCls: 'vc-notification',
  pauseOnHover: undefined,
  stack: undefined,
})

/**
 * Map Vue's TransitionGroup enter/leave class hooks onto the rc-motion
 * style class names that antdv-next 6.4.0 notification styles target
 * (-enter-start / -enter-active / -leave-start / -leave-active).
 *
 * The shared @v-c/util getTransitionGroupProps puts -leave-active in the
 * leaveActiveClass, which means the notice jumps straight to opacity:0
 * on leave without animating. Wire each phase to the correct rc-motion
 * suffix so the opacity/transform transition runs.
 */
function buildMotionGroupProps(name: string, override?: Partial<TransitionGroupProps>): TransitionGroupProps {
  return {
    name,
    appear: true,
    // ENTER: from = opacity 0 (-enter-start / -appear-start)
    //        to   = opacity 1 (-enter-active / -appear-active)
    enterFromClass: `${name} ${name}-enter ${name}-appear ${name}-enter-start ${name}-appear-start`,
    enterActiveClass: `${name} ${name}-enter ${name}-appear`,
    enterToClass: `${name} ${name}-enter ${name}-appear ${name}-enter-active ${name}-appear-active`,
    // LEAVE: from = opacity 1 (-leave-start)
    //        to   = opacity 0 (-leave-active)
    leaveFromClass: `${name} ${name}-leave ${name}-leave-start`,
    leaveActiveClass: `${name} ${name}-leave`,
    leaveToClass: `${name} ${name}-leave ${name}-leave-active`,
    moveClass: `${name} ${name}-move`,
    ...override,
  }
}

const noticeSlotKeys: (keyof NoticeClassNames)[] = [
  'wrapper',
  'root',
  'icon',
  'section',
  'title',
  'description',
  'actions',
  'close',
  'progress',
]

function fillClassNames(
  list: (NotificationClassNames | undefined)[],
): NotificationClassNames {
  return noticeSlotKeys.reduce<NotificationClassNames>((merged, key) => {
    merged[key] = clsx(...list.map(item => item?.[key]))
    return merged
  }, {})
}

function fillStyles(
  list: (NotificationStyles | undefined)[],
): NotificationStyles {
  return noticeSlotKeys.reduce<NotificationStyles>((merged, key) => {
    merged[key] = Object.assign({}, ...list.map(item => item?.[key]))
    return merged
  }, {})
}

function getIndex(keys: { key: Key }[], key: Key): number | undefined {
  const strKey = String(key)
  const index = keys.findIndex(item => String(item.key) === strKey)
  if (index === -1) {
    return undefined
  }
  return keys.length - index - 1
}

const attrs = useAttrs()
const ctx = useNotificationContext() as Ref<NotificationContextProps>

const configList = computed(() => props.configList ?? [])
const keys = computed(() =>
  configList.value.map(config => ({ ...config, key: String(config.key) as Key })),
)

// ====================== Stack State =======================
const stackConfig = toRef(props, 'stack')
const [stackEnabled, stackParams] = useStack(stackConfig)
const listHovering = shallowRef(false)
const expanded = computed(() =>
  stackEnabled.value && (listHovering.value || keys.value.length <= (stackParams.threshold?.value ?? 0)),
)

const stackPosition = computed(() => {
  if (!stackEnabled.value || expanded.value) {
    return undefined
  }
  return {
    offset: stackParams.offset?.value,
    threshold: stackParams.threshold?.value,
  }
})

// ====================== List Measure ======================
const gap = ref(0)
const contentRef = ref<{ nativeElement: HTMLDivElement | null } | null>(null)
const [position, setNodeSize] = useListPosition(keys, stackPosition, gap)

const hasConfigList = computed(() => !!configList.value.length)
watchEffect(() => {
  if (!hasConfigList.value) {
    return
  }
  const listNode = unrefElement<HTMLDivElement>(contentRef.value?.nativeElement as any)
  if (!listNode) {
    return
  }
  const { gap: cssGap, rowGap } = window.getComputedStyle(listNode)
  const nextGap = Number.parseFloat(rowGap || cssGap) || 0
  if (gap.value !== nextGap) {
    gap.value = nextGap
  }
}, { flush: 'post' })

// Notify when list becomes empty (after motion finished).
function checkAllClosed() {
  if (configList.value.length === 0) {
    props.onAllRemoved?.(props.placement)
  }
}

// Compute motion props per placement.
const placementMotion = computed(() => {
  if (typeof props.motion === 'function') {
    return props.placement ? props.motion(props.placement) : undefined
  }
  return props.motion
})

const motionGroupProps = computed<TransitionGroupProps>(() => {
  const motion = placementMotion.value
  const groupProps = motion?.name ? buildMotionGroupProps(motion.name, motion) : {}
  // Not a listener in the template: Vapor takes the last of two hooks, and does not merge them
  const onAfterLeave = [groupProps.onAfterLeave ?? []].flat()
  return {
    appear: true,
    ...groupProps,
    onAfterLeave: (el) => {
      onAfterLeave.forEach(hook => hook(el))
      checkAllClosed()
    },
  }
})

// Vue >=3.5.39 no longer re-invokes function refs reactively, so resolving the
// exposed `nativeElement` inline would read null on the first render and record a
// 0 height, making the notices stack on top of each other. `createElementRef`
// resolves it again. One per notice: every render would add one more effect.
// sync antdv-next#623 pattern
const noticeRefs = new Map<string, (node: any) => void>()
const noticeNodes = new Map<string, HTMLDivElement>()
function getNoticeRef(key: string) {
  let noticeRef = noticeRefs.get(key)
  if (!noticeRef) {
    noticeRef = createElementRef<HTMLDivElement>(
      (node) => {
        if (node)
          noticeNodes.set(key, node)
        else
          noticeNodes.delete(key)
        setNodeSize(key, node ?? null)
      },
      (el: any) => unrefElement<HTMLDivElement>(el?.nativeElement as any) ?? null,
    )
    noticeRefs.set(key, noticeRef)
  }
  return noticeRef
}

// Cleanup node sizes when items leave permanently.
watch(keys, (next, prev) => {
  if (!prev) {
    return
  }
  const nextKeySet = new Set(next.map(item => String(item.key)))
  prev.forEach((item) => {
    const key = String(item.key)
    if (!nextKeySet.has(key)) {
      setNodeSize(key, null)
      noticeRefs.delete(key)
      noticeNodes.delete(key)
    }
  })
})

// ======================== Notices =========================
const notices = computed(() =>
  keys.value.map((config) => {
    const {
      key,
      placement: _itemPlacement,
      classNames: configClassNames,
      styles: configStyles,
      className: configClassName,
      onClose: configOnClose,
      ...notificationConfig
    } = config
    const strKey = String(key)
    const notificationIndex = getIndex(keys.value, key)
    const stackInThreshold
      = stackEnabled.value && notificationIndex !== undefined && notificationIndex < (stackParams.threshold?.value ?? 0)

    return {
      key: strKey,
      props: {
        ...notificationConfig,
        prefixCls: props.prefixCls,
        class: clsx((config as any).class, ctx.value?.classNames?.notice, configClassName),
        classNames: fillClassNames([props.classNames, configClassNames]),
        styles: fillStyles([props.styles, configStyles]),
        components: {
          ...props.components,
          ...(config as NotificationListConfig).components,
        },
        hovering: stackEnabled.value && listHovering.value,
        pauseOnHover: config.pauseOnHover ?? props.pauseOnHover,
        offset: position.value.notificationPosition.get(strKey),
        notificationIndex,
        stackInThreshold,
        onClose: () => {
          configOnClose?.()
          props.onNoticeClose?.(key)
        },
      },
    }
  }),
)

// The Virtual DOM calls the refs again when the list renders, and Vapor does not.
watch(notices, () => {
  noticeNodes.forEach((node, key) => setNodeSize(key, node))
}, { flush: 'post' })

// ========================= Render =========================
const listPrefixCls = computed(() => `${props.prefixCls}-list`)

const mergedClass = computed(() => {
  const { prefixCls } = props
  return clsx(
    prefixCls,
    listPrefixCls.value,
    `${prefixCls}-${props.placement}`,
    ctx.value?.classNames?.list,
    props.className,
    props.classNames?.list,
    attrs.class as any,
    {
      [`${prefixCls}-stack`]: stackEnabled.value,
      [`${prefixCls}-stack-expanded`]: expanded.value,
      [`${listPrefixCls.value}-hovered`]: listHovering.value,
    },
  )
})
</script>

<template>
  <div :class="mergedClass" :style="[styles?.list, style]">
    <Content
      ref="contentRef"
      :list-prefix-cls="listPrefixCls"
      :height="position.totalHeight"
      :top-notice-height="position.topNoticeHeight"
      :top-notice-width="position.topNoticeWidth"
      :class-name="classNames?.listContent"
      :style="styles?.listContent"
      @mouseenter="listHovering = true"
      @mouseleave="listHovering = false"
    >
      <TransitionGroup v-bind="motionGroupProps">
        <Notification v-for="notice in notices" :key="notice.key" :ref="getNoticeRef(notice.key)" v-bind="notice.props" />
      </TransitionGroup>
    </Content>
  </div>
</template>
