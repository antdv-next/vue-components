<script setup lang="ts">
import type { CustomTagProps } from '../../BaseSelect/interface'
import type { DisplayValueType } from '../../interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, isVNode } from 'vue'
import useBaseProps from '../../hooks/useBaseProps'
import useContent from '../../hooks/useContent'
import { getTitle } from '../../utils/commonUtil'
import { cloneLabel } from '../../utils/labelUtil'
import { useSelectInputContext } from '../context'

/** A tag, or the rest of them */
export interface SelectorItemProps {
  item?: DisplayValueType
  index?: number
  /** The values that have no tag, for the rest */
  omittedValues?: DisplayValueType[]
}

defineOptions({ name: 'SelectorItem', inheritAttrs: false })

const props = defineProps<SelectorItemProps>()

const selectInputContext = useSelectInputContext()
const baseProps = useBaseProps()
const renderNode = useRenderNode()
const emptyNode = null

const itemPrefixCls = computed(() => `${selectInputContext.value?.prefixCls ?? ''}-selection-item`)
const closable = computed(() => !!props.item && !baseProps.value?.disabled && !props.item.disabled)

// ===================== Content ======================
const removeIcon = useContent(() => selectInputContext.value?.removeIcon ?? '×')
const restContent = useContent(
  () => baseProps.value?.maxTagPlaceholder ?? defaultMaxTagPlaceholder,
  () => props.omittedValues,
)

function defaultMaxTagPlaceholder(omittedValues: DisplayValueType[]) {
  return `+ ${omittedValues.length} ...`
}

/** The rest has been read already, for the title. */
function getLabel(): any {
  if (!props.item) {
    const content = restContent.getContent()
    return isVNode(content) ? cloneLabel(content) : content
  }
  const { label } = props.item
  const maxLength = baseProps.value?.maxTagTextLength
  if (typeof maxLength === 'number' && (typeof label === 'string' || typeof label === 'number')) {
    const strLabel = String(label)
    return strLabel.length > maxLength ? `${strLabel.slice(0, maxLength)}...` : label
  }
  return cloneLabel(label)
}

function getItemTitle() {
  return props.item ? getTitle(props.item) : getTitle({ title: restContent.read() })
}

// ====================== Remove ======================
function onPreventMouseDown(event: MouseEvent) {
  event.preventDefault()
  event.stopPropagation()
}

function onClose(event?: MouseEvent) {
  if (event) {
    event.stopPropagation()
  }
  // It is removed by identity, and Vapor keeps the last object of a prop if the next one has
  // the same content
  const { displayValues, onSelectorRemove } = selectInputContext.value ?? {}
  onSelectorRemove?.(displayValues?.[props.index!] ?? props.item!)
}

function getRemoveClass() {
  return clsx(`${itemPrefixCls.value}-remove`, baseProps.value?.classNames?.itemRemove)
}

// ====================== Custom ======================
function onCustomMouseDown(event: MouseEvent) {
  onPreventMouseDown(event)
  baseProps.value?.toggleOpen?.(!baseProps.value.triggerOpen)
}

/** Getters, as Vapor calls the function again for what it reads only. */
function getTagProps(): CustomTagProps {
  return {
    get label() {
      if (!props.item)
        restContent.read()
      return getLabel()
    },
    get value() { return props.item?.value },
    get index() { return props.index ?? 0 },
    get disabled() { return !!props.item?.disabled },
    get closable() { return closable.value },
    get onClose() { return (props.item ? onClose : undefined) as CustomTagProps['onClose'] },
    get isMaxTag() { return !props.item },
  }
}
</script>

<template>
  <span v-if="typeof baseProps?.tagRender === 'function'" @mousedown="onCustomMouseDown">
    <component :is="renderNode(baseProps.tagRender, getTagProps())" />
  </span>
  <span
    v-else
    :title="getItemTitle()"
    :class="clsx(itemPrefixCls, { [`${itemPrefixCls}-disabled`]: item?.disabled }, baseProps?.classNames?.item)"
    :style="baseProps?.styles?.item"
  >
    <span
      :class="clsx(`${itemPrefixCls}-content`, baseProps?.classNames?.itemContent)"
      :style="baseProps?.styles?.itemContent"
    >
      <component :is="renderNode(getLabel())" />
    </span>
    <span
      v-if="closable"
      :class="getRemoveClass()"
      :style="{ userSelect: 'none', WebkitUserSelect: 'none', ...baseProps?.styles?.itemRemove }"
      unselectable="on"
      aria-hidden="true"
      @mousedown="onPreventMouseDown"
      @click="onClose"
    >
      <component :is="removeIcon.getNode()" v-if="removeIcon.read() !== undefined" :key="removeIcon.getKey()" />
      <span v-else :class="getRemoveClass().split(/\s+/).map(cls => `${cls}-icon`).join(' ')">×</span>
    </span>
    <component :is="emptyNode" v-else />
  </span>
</template>
