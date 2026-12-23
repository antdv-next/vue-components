<script setup lang="ts">
import type { DefaultPanelProps } from '../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed } from 'vue'

defineOptions({ name: 'TourDefaultPanel', inheritAttrs: false })

const props = withDefaults(defineProps<DefaultPanelProps>(), {
  arrow: undefined,
  description: undefined,
  mask: undefined,
  scrollIntoViewOptions: undefined,
  closeIcon: undefined,
  closable: undefined,
})

const renderNode = useRenderNode()
// Next and Finish are one button, so that it keeps the focus on the last step
const isLast = computed(() => props.current === props.total! - 1)
</script>

<template>
  <div :class="clsx(`${prefixCls}-panel`, $attrs.class as any)">
    <div :class="clsx(`${prefixCls}-section`, classNames?.section)" :style="styles?.section">
      <button
        v-if="closable"
        type="button"
        :onClick="onClose"
        aria-label="Close"
        v-bind="pickAttrs(closable, { aria: true, data: true })"
        :class="clsx(`${prefixCls}-close`, classNames?.close)"
        :style="styles?.close"
      >
        <span v-if="closable.closeIcon === undefined || closable.closeIcon === null" :class="`${prefixCls}-close-x`">&times;</span>
        <template v-else>
          <component :is="renderNode(closable.closeIcon)" />
        </template>
      </button>
      <div :class="clsx(`${prefixCls}-header`, classNames?.header)" :style="styles?.header">
        <div :class="clsx(`${prefixCls}-title`, classNames?.title)" :style="styles?.title">
          <component :is="renderNode(title)" />
        </div>
      </div>
      <div :class="clsx(`${prefixCls}-description`, classNames?.description)" :style="styles?.description">
        <component :is="renderNode(description)" />
      </div>
      <div :class="clsx(`${prefixCls}-footer`, classNames?.footer)" :style="styles?.footer">
        <div :class="`${prefixCls}-sliders`">
          <template v-if="total! > 1">
            <span v-for="(_, index) in total" :key="index" :class="index === current ? 'active' : ''" />
          </template>
        </div>
        <div :class="clsx(`${prefixCls}-actions`, classNames?.actions)" :style="styles?.actions">
          <button v-if="current !== 0" :class="`${prefixCls}-prev-btn`" :onClick="onPrev">
            {{ 'Prev' }}
          </button>
          <button :class="`${prefixCls}-${isLast ? 'finish' : 'next'}-btn`" :onClick="isLast ? onFinish : onNext">
            {{ isLast ? 'Finish' : 'Next' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
