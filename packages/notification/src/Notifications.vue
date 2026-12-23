<script setup lang="ts">
import type {
  InnerOpenConfig,
  Key,
  NotificationListConfig,
  NotificationListProps,
  NotificationsProps,
  NotificationsRef,
  Placement,
  Placements,
} from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, shallowRef, watch } from 'vue'
import NotificationList from './NotificationList/index.vue'

defineOptions({ name: 'Notifications' })

const props = withDefaults(defineProps<NotificationsProps>(), {
  prefixCls: 'vc-notification',
  pauseOnHover: undefined,
  stack: undefined,
})

const renderNode = useRenderNode()
const configList = shallowRef<NotificationListConfig[]>([])

function onNoticeClose(key: Key) {
  configList.value = configList.value.filter(item => item.key !== key)
}

defineExpose<NotificationsRef>({
  open: (config: NotificationListConfig) => {
    const list = configList.value
    let clone = [...list]
    const index = clone.findIndex(item => item.key === config.key)
    const innerConfig: InnerOpenConfig = { ...config }
    if (index >= 0) {
      innerConfig.times = ((list[index] as InnerOpenConfig)?.times ?? 0) + 1
      clone[index] = innerConfig
    }
    else {
      innerConfig.times = 0
      clone.push(innerConfig)
    }
    const maxCount = props.maxCount ?? 0
    if (maxCount > 0 && clone.length > maxCount) {
      clone = clone.slice(-maxCount)
    }
    configList.value = clone
  },
  close: onNoticeClose,
  destroy: () => {
    configList.value = []
  },
})

const placements = shallowRef<Placements>({})

watch(configList, () => {
  const next: Placements = {}
  configList.value.forEach((config) => {
    const placement = (config.placement ?? 'topRight') as Placement
    next[placement] = next[placement] || []
    next[placement]!.push(config)
  })
  // Keep existing placements so empty lists can finish leave motion.
  Object.keys(placements.value).forEach((placement) => {
    next[placement as Placement] = next[placement as Placement] || []
  })
  placements.value = next
})

function onAllNoticeRemoved(placement: Placement) {
  const clone = { ...placements.value }
  const list = clone[placement] || []
  if (!list.length) {
    delete clone[placement]
  }
  placements.value = clone
}

const emptyRef = shallowRef(false)
watch(placements, () => {
  if (Object.keys(placements.value).length > 0) {
    emptyRef.value = true
  }
  else if (emptyRef.value) {
    props.onAllRemoved?.()
    emptyRef.value = false
  }
})

const mergedPrefixCls = computed(() => props.prefixCls ?? 'vc-notification')

function getListProps(placement: Placement): NotificationListProps {
  return {
    configList: placements.value[placement],
    placement,
    prefixCls: mergedPrefixCls.value,
    pauseOnHover: props.pauseOnHover,
    classNames: props.classNames,
    styles: props.styles,
    components: props.components,
    className: props.className?.(placement),
    style: props.style?.(placement),
    motion: props.motion,
    stack: props.stack,
    onAllRemoved: onAllNoticeRemoved,
    onNoticeClose,
  }
}

function renderList(placement: Placement) {
  const createList = () => createNode(NotificationList, () => getListProps(placement))
  const { renderNotifications } = props
  // Runs as one function: in Vapor the list belongs to the function that creates it
  return renderNode(renderNotifications
    ? () => renderNotifications(createList(), { prefixCls: mergedPrefixCls.value, key: placement })
    : createList)
}
</script>

<template>
  <Teleport v-if="container" :to="container">
    <component :is="renderList(placement)" v-for="placement in Object.keys(placements) as Placement[]" :key="placement" />
  </Teleport>
</template>
