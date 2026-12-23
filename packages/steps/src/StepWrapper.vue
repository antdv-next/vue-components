<script setup lang="ts">
import type { StepWrapperProps } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import { isNonNullable } from '@v-c/util/dist/is'
import { computed, toRaw } from 'vue'
import { useStepIconSemanticProvider, useStepsContext } from './Context'
import StepIcon from './StepIcon.vue'
import { useUnstableContext } from './UnstableContext'

/** The icon and the text of a step, i.e. what `itemWrapperRender` gets. */
defineOptions({ name: 'StepWrapper', inheritAttrs: false })

const props = withDefaults(defineProps<StepWrapperProps>(), { last: undefined })

// See `Step`
const rawProps = toRaw(props)

const stepsContext = useStepsContext()
const { railFollowPrevStatus } = useUnstableContext()
const renderNode = useRenderNode()

// ========================== Data ==========================
// The data is another object once the status changes, which must not mount the content again
const getTitle = useStable(() => rawProps.data.title)
const getSubTitle = useStable(() => rawProps.data.subTitle)
const getContent = useStable(() => rawProps.data.content ?? rawProps.data.description)

useStepIconSemanticProvider(computed(() => ({
  className: props.data.classNames?.icon,
  style: props.data.styles?.icon,
})))

// ========================== Icon ==========================
// The template has the default icon itself, instead of an empty `StepIcon`. See there for the node.
const emptyNode = null

function renderIcon() {
  // Copies the getters and not what they return, see `renderInfo` of `Step`
  const info = Object.defineProperties({ components: { Icon: StepIcon } }, Object.getOwnPropertyDescriptors(props.renderInfo))
  return props.iconRender?.(createNode(StepIcon), info as any)
}
</script>

<template>
  <div
    :class="[`${rawProps.itemCls}-wrapper`, rawProps.classNames?.itemWrapper, rawProps.data.classNames?.wrapper]"
    :style="[rawProps.styles?.itemWrapper, rawProps.data.styles?.wrapper]"
    v-bind="$attrs"
  >
    <component :is="renderNode(renderIcon)" v-if="rawProps.iconRender" />
    <div
      v-else
      :class="[`${stepsContext?.prefixCls}-item-icon`, stepsContext?.classNames?.itemIcon, rawProps.data.classNames?.icon]"
      :style="[stepsContext?.styles?.itemIcon, rawProps.data.styles?.icon]"
    >
      <component :is="emptyNode" />
    </div>

    <div
      :class="[`${rawProps.itemCls}-section`, rawProps.classNames?.itemSection, rawProps.data.classNames?.section]"
      :style="[rawProps.styles?.itemSection, rawProps.data.styles?.section]"
    >
      <div
        :class="[`${rawProps.itemCls}-header`, rawProps.classNames?.itemHeader, rawProps.data.classNames?.header]"
        :style="[rawProps.styles?.itemHeader, rawProps.data.styles?.header]"
      >
        <div
          v-if="isNonNullable(getTitle())"
          :class="[`${rawProps.itemCls}-title`, rawProps.classNames?.itemTitle, rawProps.data.classNames?.title]"
          :style="[rawProps.styles?.itemTitle, rawProps.data.styles?.title]"
        >
          <component :is="renderNode(getTitle())" />
        </div>
        <div
          v-if="isNonNullable(getSubTitle())"
          :title="typeof rawProps.data.subTitle === 'string' ? rawProps.data.subTitle : undefined"
          :class="[`${rawProps.itemCls}-subtitle`, rawProps.classNames?.itemSubtitle, rawProps.data.classNames?.subtitle]"
          :style="[rawProps.styles?.itemSubtitle, rawProps.data.styles?.subtitle]"
        >
          <component :is="renderNode(getSubTitle())" />
        </div>
        <div
          v-if="!rawProps.last"
          :class="[`${rawProps.itemCls}-rail`, `${rawProps.itemCls}-rail-${railFollowPrevStatus ? rawProps.data.status : rawProps.nextStatus}`, rawProps.classNames?.itemRail, rawProps.data.classNames?.rail]"
          :style="[rawProps.styles?.itemRail, rawProps.data.styles?.rail]"
        />
      </div>
      <div
        v-if="isNonNullable(getContent())"
        :class="[`${rawProps.itemCls}-content`, rawProps.classNames?.itemContent, rawProps.data.classNames?.content]"
        :style="[rawProps.styles?.itemContent, rawProps.data.styles?.content]"
      >
        <component :is="renderNode(getContent())" />
      </div>
    </div>
  </div>
</template>
