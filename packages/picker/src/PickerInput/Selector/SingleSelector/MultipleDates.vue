<script setup lang="ts">
import type { MultipleDatesProps } from '../interface'
import Overflow from '@v-c/overflow'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

defineOptions({ name: 'MultipleDates' })

const props = withDefaults(defineProps<MultipleDatesProps>(), {
  removeIcon: '×',
  placeholder: undefined,
})

const renderNode = useRenderNode()

/** The placeholder of the remove button, which the rest never has */
const emptyNode: any = null

function onClose(date: any, event?: MouseEvent) {
  event?.stopPropagation()
  if (!props.disabled)
    props.onRemove(date)
}

function renderTag(date: any) {
  return props.tagRender!({
    label: props.formatDate(date),
    value: date,
    disabled: !!props.disabled,
    onClose: event => onClose(date, event),
    closable: !props.disabled,
  })
}

/** The one of `format`, which may return anything */
function getTitle(content: unknown) {
  return typeof content === 'string' ? content : undefined
}
</script>

<template>
  <div :class="`${prefixCls}-selector`">
    <Overflow
      :prefix-cls="`${prefixCls}-selection-overflow`"
      :data="value"
      :item-key="formatDate"
      :max-count="maxTagCount"
    >
      <template #item="{ item }">
        <component :is="renderNode(renderTag, item)" v-if="tagRender" />
        <span v-else :class="`${prefixCls}-selection-item`" :title="getTitle(formatDate(item))">
          <span :class="`${prefixCls}-selection-item-content`">{{ formatDate(item) }}</span>
          <span
            v-if="!disabled"
            :class="`${prefixCls}-selection-item-remove`"
            @mousedown.prevent
            @click="onClose(item, $event)"
          >
            <component :is="renderNode(removeIcon)" />
          </span>
        </span>
      </template>
      <template #rest="{ omittedItems }">
        <span :class="`${prefixCls}-selection-item`" :title="`+ ${omittedItems.length} ...`">
          <span :class="`${prefixCls}-selection-item-content`">{{ `+ ${omittedItems.length} ...` }}</span>
          <component :is="emptyNode" />
        </span>
      </template>
    </Overflow>
    <span v-if="!value.length" :class="`${prefixCls}-selection-placeholder`">
      <component :is="renderNode(placeholder)" />
    </span>
  </div>
</template>
