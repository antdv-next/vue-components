<script setup lang="ts">
import type { GroupPreviewConfig, GroupPreviewState, OnGroupPreview, PreviewGroupProps, PreviewGroupSlots } from './interface'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import { computed, shallowRef, toRef, watch } from 'vue'
import { usePreviewGroupProvider } from './context'
import GroupPreview from './GroupPreview.vue'
import usePreviewItems from './hooks/usePreviewItems'

defineOptions({ name: 'ImagePreviewGroup', inheritAttrs: false })

const props = withDefaults(defineProps<PreviewGroupProps>(), {
  previewPrefixCls: 'vc-image-preview',
  icons: () => ({}),
  preview: undefined,
  children: undefined,
})

const emit = defineEmits<{
  change: [current: number, prevCurrent: number]
}>()

defineSlots<PreviewGroupSlots>()

const mergedPreviewConfig = computed<GroupPreviewConfig>(() => {
  if (props.preview && typeof props.preview === 'object') {
    return props.preview
  }
  return {}
})

const previewOpen = computed(() => mergedPreviewConfig.value.open)
const previewCurrent = computed(() => mergedPreviewConfig.value.current)

const canPreview = computed(() => props.preview !== false && props.preview !== null)

// ========================== Items ===========================
const [mergedItems, register, fromItems, isSrcFailed] = usePreviewItems(toRef(props, 'items'))

// ========================= Preview ==========================
const [current, setCurrent] = useMergedState<number>(0, {
  value: previewCurrent as any,
})

const srcFailed = computed(() => isSrcFailed(mergedItems.value[current.value]?.data.src))

let keepOpenIndex = false

// >>> Visible
const [isShowPreview, setShowPreview] = useMergedState<boolean>(!!previewOpen.value, {
  value: previewOpen as any,
})

function triggerShowPreview(next: boolean) {
  const prev = isShowPreview.value
  setShowPreview(next)

  if (next !== prev) {
    mergedPreviewConfig.value.onOpenChange?.(next, { current: current.value })
  }
}

// >>> Position
const mousePosition = shallowRef<null | { x: number, y: number }>(null)

const onPreviewFromImage: OnGroupPreview = (id, imageSrc, mouseX, mouseY) => {
  if (!canPreview.value) {
    return
  }

  const itemsList = mergedItems.value
  const index = fromItems.value
    ? itemsList.findIndex(item => item.data.src === imageSrc)
    : itemsList.findIndex(item => item.id === id)

  setCurrent(index < 0 ? 0 : index)
  triggerShowPreview(true)
  mousePosition.value = { x: mouseX, y: mouseY }
  keepOpenIndex = true
}

// Reset current when reopen
watch(isShowPreview, (open) => {
  if (open) {
    if (!keepOpenIndex) {
      setCurrent(0)
    }
  }
  else {
    keepOpenIndex = false
  }
})

watch(canPreview, (enabled) => {
  if (!enabled) {
    setShowPreview(false)
  }
})

// ========================== Events ==========================
function onInternalChange(next: number, prev: number) {
  setCurrent(next)
  mergedPreviewConfig.value.onChange?.(next, prev)
  emit('change', next, prev)
}

function onPreviewClose() {
  triggerShowPreview(false)
  mousePosition.value = null
}

// ========================= Context ==========================
usePreviewGroupProvider({
  register,
  onPreview: onPreviewFromImage,
  canPreview,
})

// ========================== Render ==========================
/** A placeholder of its own, which Test Utils does not print like the one of a `v-if`. */
const emptyNode = null

const previewState: GroupPreviewState = {
  get data() { return mergedItems.value[current.value]?.data },
  get count() { return mergedItems.value.length },
  get current() { return current.value },
  get open() { return isShowPreview.value },
  get mousePosition() { return mousePosition.value },
  get srcFailed() { return srcFailed.value },
  onClose: onPreviewClose,
  onChange: onInternalChange,
}
</script>

<template>
  <slot>
    <component :is="emptyNode" />
  </slot>
  <GroupPreview
    v-if="canPreview"
    :group="props"
    :config="mergedPreviewConfig"
    :state="previewState"
    :slots="{ ...$slots }"
  />
  <component :is="emptyNode" v-else />
</template>
