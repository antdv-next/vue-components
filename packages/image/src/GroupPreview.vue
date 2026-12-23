<script setup lang="ts">
import type { GroupPreviewConfig, GroupPreviewState, PreviewGroupProps, PreviewGroupSlots } from './interface'
import { toRenderFunction } from './objectSlot'
import Preview from './Preview/Preview.vue'

/**
 * A component of its own, so that a change of the registered images or the current one
 * only renders the preview. Rendering the default slot again would render the images again,
 * and one that registers something new each time would never stop.
 */
defineOptions({ name: 'ImagePreviewGroupPreview', inheritAttrs: false })

const props = defineProps<{
  group: PreviewGroupProps
  config: GroupPreviewConfig
  state: GroupPreviewState
  /** A new object with each render of the group, so that the preview renders along with it */
  slots: PreviewGroupSlots
}>()

function getImgCommonProps() {
  const { src: _src, ...imgCommonProps } = props.state.data || ({} as any)
  return imgCommonProps
}

function getRestConfig() {
  const { open: _open, current: _current, onOpenChange: _onOpenChange, onChange: _onChange, ...restConfig } = props.config
  return restConfig as any
}

function getImageRender() {
  return props.config.imageRender ?? toRenderFunction(() => props.slots.image, 'imageNode')
}

function getActionsRender() {
  const { config, slots } = props
  return config.actionsRender === undefined
    ? toRenderFunction(() => props.slots.actions, 'actionsNode') ?? slots.actionsRender
    : config.actionsRender
}

function getCountRender(): any {
  const { config, slots } = props
  if (slots.count) {
    return (current: number, total: number) => props.slots.count?.({ current, total })
  }
  return slots.countRender
    ? (current: number, total: number) => props.slots.countRender?.(current, total)
    : config.countRender
}
</script>

<template>
  <Preview
    :open="state.open"
    :prefix-cls="group.previewPrefixCls!"
    :on-close="state.onClose"
    :mouse-position="state.mousePosition"
    :img-common-props="getImgCommonProps()"
    :src="state.data?.src"
    :src-failed="state.srcFailed"
    :fallback="group.fallback"
    :icons="group.icons"
    :current="state.current"
    :count="state.count"
    :on-change="state.onChange"
    v-bind="getRestConfig()"
    :image-render="getImageRender()"
    :actions-render="getActionsRender()"
    :count-render="getCountRender()"
    :class-names="group.classNames?.popup"
    :styles="group.styles?.popup"
  />
</template>
