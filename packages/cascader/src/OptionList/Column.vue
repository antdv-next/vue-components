<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { DefaultOptionType, LegacyKey, SingleValueType } from '../interface'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import isEqual from '@v-c/util/dist/isEqual'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, shallowRef, watch } from 'vue'
import { useCascaderContext } from '../context'
import { SEARCH_MARK } from '../hooks/useSearchOptions'
import { FIX_LABEL, isLeaf, scrollIntoParentView, toPathKey } from '../utils/commonUtil'
import { copyNode, getOptionLabel } from '../utils/labelUtil'
import Checkbox from './Checkbox.vue'

export interface ColumnProps {
  prefixCls: string
  multiple?: boolean
  options: DefaultOptionType[]
  /** Current Column opened item key */
  activeValue?: LegacyKey
  /** The value path before current column */
  prevValuePath: LegacyKey[]
  onToggleOpen: (open: boolean) => void
  onSelect: (valuePath: SingleValueType, leaf: boolean) => void
  onActive: (valuePath: SingleValueType) => void
  checkedSet: Set<LegacyKey>
  halfCheckedSet: Set<LegacyKey>
  loadingKeys: LegacyKey[]
  isSelectable: (option: DefaultOptionType) => boolean
  disabled?: boolean
}

/** What of an option does not change with the state of the list */
interface OptionInfo {
  option: DefaultOptionType
  label: any
  value: LegacyKey
  isLeaf: boolean
  title?: string
  fullPath: SingleValueType
  fullPathKey: string
  ariaProps: Record<string, any>
}

defineOptions({ name: 'Column', inheritAttrs: false })

const props = defineProps<ColumnProps>()

const menuRef = shallowRef<HTMLUListElement | null>(null)
const context = useCascaderContext()
const renderNode = useRenderNode()
const emptyNode = null

const menuPrefixCls = computed(() => `${props.prefixCls}-menu`)
const menuItemPrefixCls = computed(() => `${props.prefixCls}-menu-item`)

function isHoverOpen() {
  return context.value?.expandTrigger === 'hover'
}

function isOptionDisabled({ option }: OptionInfo) {
  return props.disabled || option.disabled
}

// ============================ Option ============================
// The list gives new props for every change of its state, but mostly with the same values
const mergedOptions = computed(() => props.options)
const mergedPrevValuePath = computed(() => props.prevValuePath)

function isSameInfo(prevInfo: OptionInfo, info: OptionInfo) {
  return (['option', 'label', 'value', 'title', 'isLeaf'] as const).every(key => prevInfo[key] === info[key])
    // Not by the key, `1` and `'1'` have the same one
    && isEqual(prevInfo.fullPath, info.fullPath, true)
    && isEqual(prevInfo.ariaProps, info.ariaProps, true)
}

const optionInfoList = computed<OptionInfo[]>((prevList) => {
  const fieldNames = context.value?.fieldNames
  if (!fieldNames) {
    return []
  }

  return mergedOptions.value.map((option, index) => {
    const searchOptions: Record<string, any>[] = option[SEARCH_MARK]
    const label = option[FIX_LABEL] ?? option[fieldNames.label]
    const value = option[fieldNames.value]

    // Get real value of option. Search option is different way.
    const fullPath = searchOptions
      ? searchOptions.map(opt => opt[fieldNames.value])
      : [...mergedPrevValuePath.value, value]

    const info: OptionInfo = {
      option,
      label,
      value,
      isLeaf: isLeaf(option, fieldNames),
      title: [option.title, label].find(title => typeof title === 'string'),
      fullPath,
      fullPathKey: toPathKey(fullPath),
      ariaProps: pickAttrs(option, { aria: true, data: true }),
    }
    // What `optionRender` returned is only made again for another object in Vapor
    const prevInfo = prevList?.[index]
    return prevInfo && isSameInfo(prevInfo, info) ? prevInfo : info
  })
})

watch(
  () => props.activeValue,
  () => {
    if (menuRef.value) {
      const selector = `.${menuItemPrefixCls.value}-active`
      const activeElement = menuRef.value.querySelector<HTMLElement>(selector)

      if (activeElement) {
        scrollIntoParentView(activeElement)
      }
    }
  },
  { flush: 'post' },
)

// >>>>> Open
function triggerOpenPath(info: OptionInfo) {
  if (isOptionDisabled(info)) {
    return
  }
  const nextValueCells = [...info.fullPath]
  if (isHoverOpen() && info.isLeaf) {
    nextValueCells.pop()
  }
  props.onActive(nextValueCells)
}

// >>>>> Selection
function triggerSelect(info: OptionInfo) {
  if (props.isSelectable(info.option) && !isOptionDisabled(info)) {
    // Another array, or the list would not open the path of a value that is selected again
    props.onSelect([...info.fullPath], info.isLeaf)
  }
}

function onItemClick(info: OptionInfo) {
  triggerOpenPath(info)
  if (info.option.disableCheckbox) {
    return
  }
  if (!props.multiple || info.isLeaf) {
    triggerSelect(info)
  }
}

function onItemDoubleClick() {
  if (context.value?.changeOnSelect) {
    props.onToggleOpen(false)
  }
}

function onItemMouseEnter(info: OptionInfo) {
  if (isHoverOpen()) {
    triggerOpenPath(info)
  }
}

function onItemMouseDown(event: MouseEvent) {
  // Prevent selector from blurring
  event.preventDefault()
}

function onCheckboxClick(event: MouseEvent, info: OptionInfo) {
  if (info.option.disableCheckbox) {
    return
  }
  event.stopPropagation()
  triggerSelect(info)
}

// ============================ Render ============================
function isLoading({ fullPathKey }: OptionInfo) {
  return props.loadingKeys.includes(fullPathKey)
}

function isChecked({ fullPathKey }: OptionInfo) {
  return props.checkedSet.has(fullPathKey)
}

function getItemClass(info: OptionInfo) {
  const itemPrefixCls = menuItemPrefixCls.value
  const { activeValue } = props
  return clsx(itemPrefixCls, context.value?.classNames?.popup?.listItem, {
    [`${itemPrefixCls}-expand`]: !info.isLeaf,
    [`${itemPrefixCls}-active`]: activeValue === info.value || activeValue === info.fullPathKey,
    [`${itemPrefixCls}-disabled`]: isOptionDisabled(info),
    [`${itemPrefixCls}-loading`]: isLoading(info),
  })
}

const itemStyle = computed<CSSProperties>(() => ({
  ...context.value?.popupMenuColumnStyle,
  ...context.value?.styles?.popup?.listItem,
}))

function hasOptionRender({ value }: OptionInfo) {
  return !!context.value?.optionRender && value !== '__EMPTY__'
}

/** Text needs no component, which most labels are. */
function isTextLabel(info: OptionInfo) {
  return ['string', 'number'].includes(typeof info.label) && !hasOptionRender(info)
}
</script>

<template>
  <ul
    v-if="context?.fieldNames"
    ref="menuRef"
    :class="clsx(menuPrefixCls, context.classNames?.popup?.list)"
    :style="context.styles?.popup?.list"
    role="menu"
  >
    <li
      v-for="info in optionInfoList"
      v-bind="info.ariaProps"
      :key="info.fullPathKey"
      :class="getItemClass(info)"
      :style="itemStyle"
      role="menuitemcheckbox"
      :title="info.title"
      :aria-checked="isChecked(info)"
      :data-path-key="info.fullPathKey"
      @click="onItemClick(info)"
      @dblclick="onItemDoubleClick"
      @mouseenter="onItemMouseEnter(info)"
      @mousedown="onItemMouseDown"
    >
      <Checkbox
        v-if="multiple"
        :prefix-cls="`${prefixCls}-checkbox`"
        :checked="isChecked(info)"
        :half-checked="halfCheckedSet.has(info.fullPathKey)"
        :disabled="isOptionDisabled(info) || info.option.disableCheckbox"
        :disable-checkbox="info.option.disableCheckbox"
        :on-click="(event: MouseEvent) => onCheckboxClick(event, info)"
      />
      <component :is="emptyNode" v-else />
      <div v-if="isTextLabel(info)" :class="`${menuItemPrefixCls}-content`">
        {{ info.label }}
      </div>
      <div v-else :class="`${menuItemPrefixCls}-content`">
        <component
          :is="hasOptionRender(info)
            ? renderNode(context.optionRender, info.option)
            : renderNode(getOptionLabel(info.label))"
        />
      </div>
      <div v-if="!isLoading(info) && isVueRenderable(context.expandIcon) && !info.isLeaf" :class="`${menuItemPrefixCls}-expand-icon`">
        <component :is="renderNode(copyNode(context.expandIcon))" />
      </div>
      <component :is="emptyNode" v-else />
      <div v-if="isLoading(info) && isVueRenderable(context.loadingIcon)" :class="`${menuItemPrefixCls}-loading-icon`">
        <component :is="renderNode(copyNode(context.loadingIcon))" />
      </div>
      <component :is="emptyNode" v-else />
    </li>
  </ul>
</template>
