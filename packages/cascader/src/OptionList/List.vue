<script setup lang="ts">
import type { Ref } from 'vue'
import type { DefaultOptionType, InternalFieldNames, LegacyKey, SingleValueType } from '../interface'
import { clsx } from '@v-c/util'
import { computed, nextTick, shallowRef, toRef, watch, watchEffect } from 'vue'
import { useCascaderContext } from '../context'
import {
  FIX_LABEL,
  getFullPathKeys,
  isLeaf,
  scrollIntoParentView,
  toPathKey,
  toPathKeys,
  toPathValueStr,
} from '../utils/commonUtil'
import { toPathOptions } from '../utils/treeUtil'
import Column from './Column.vue'
import useActive from './useActive'
import useKeyboard from './useKeyboard'

export interface RawOptionListProps {
  prefixCls: string
  multiple?: boolean
  searchValue?: string
  toggleOpen: (open?: boolean) => void
  notFoundContent?: any
  direction?: 'ltr' | 'rtl'
  open?: boolean
  disabled?: boolean
  lockOptions?: boolean
}

defineOptions({ name: 'RawOptionList', inheritAttrs: false })

const props = withDefaults(defineProps<RawOptionListProps>(), {
  searchValue: '',
  direction: 'ltr',
  // BaseSelect has `undefined` for a moment when its `open` is no longer controlled
  open: false,
})

const containerRef = shallowRef<HTMLDivElement | null>(null)

const context = useCascaderContext()

const mergedPrefixCls = computed(() => context.value?.popupPrefixCls || props.prefixCls)

const mergedFieldNames = computed(() => context.value?.fieldNames)

// ========================= loadData =========================
const loadingKeys = shallowRef<LegacyKey[]>([])

function internalLoadData(valueCells: LegacyKey[]) {
  // Do not load when search
  if (!context.value?.loadData || props.searchValue) {
    return
  }

  const fieldNames = mergedFieldNames.value
  const options = context.value?.options || []
  if (!fieldNames) {
    return
  }

  const optionList = toPathOptions(valueCells as SingleValueType, options, fieldNames)
  const rawOptions = optionList.map(({ option }) => option)
  const lastOption = rawOptions[rawOptions.length - 1]

  if (lastOption && !isLeaf(lastOption, fieldNames)) {
    const pathKey = toPathKey(valueCells as SingleValueType)

    loadingKeys.value = [...loadingKeys.value, pathKey]

    context.value.loadData(rawOptions)
  }
}

watchEffect(() => {
  const fieldNames = mergedFieldNames.value
  const options = context.value?.options || []

  if (!loadingKeys.value.length || !fieldNames) {
    return
  }

  const nextLoadingKeys = loadingKeys.value.filter((loadingKey) => {
    const valueStrCells = toPathValueStr(String(loadingKey))
    const optionList = toPathOptions(valueStrCells as SingleValueType, options, fieldNames, true)
      .map(({ option }) => option)
    const lastOption = optionList[optionList.length - 1]

    return !(!lastOption || lastOption[fieldNames.children] || isLeaf(lastOption, fieldNames))
  })

  if (nextLoadingKeys.length !== loadingKeys.value.length) {
    loadingKeys.value = nextLoadingKeys
  }
})

// ========================== Values ==========================
const checkedSet = computed(() => new Set(toPathKeys(context.value?.values || [])))
const halfCheckedSet = computed(() => new Set(toPathKeys(context.value?.halfValues || [])))

// ====================== Accessibility =======================
const [activeValueCells, setActiveValueCells] = useActive(
  toRef(() => !!props.multiple),
  toRef(() => props.open),
)

// =========================== Path ===========================
function onPathOpen(nextValueCells: LegacyKey[]) {
  setActiveValueCells(nextValueCells)

  // Trigger loadData
  internalLoadData(nextValueCells)
}

function isSelectable(option: DefaultOptionType) {
  if (props.disabled) {
    return false
  }

  const { disabled: optionDisabled } = option
  const fieldNames = mergedFieldNames.value
  if (!fieldNames) {
    return false
  }
  const isMergedLeaf = isLeaf(option, fieldNames)

  return !!(!optionDisabled && (isMergedLeaf || context.value?.changeOnSelect || props.multiple))
}

function onPathSelect(valuePath: SingleValueType, leaf: boolean, fromKeyboard = false) {
  context.value?.onSelect(valuePath)

  if (!props.multiple
    && (leaf || (context.value?.changeOnSelect && (context.value?.expandTrigger === 'hover' || fromKeyboard)))) {
    props.toggleOpen(false)
  }
}

// ========================== Option ==========================
const filteredOptions = computed(() => {
  if (props.searchValue) {
    return context.value?.searchOptions || []
  }

  return context.value?.options || []
})

// Update only when open or lockOptions
let cachedOptions = filteredOptions.value
const mergedOptions = computed(() => {
  const options = filteredOptions.value
  if (props.open && !props.lockOptions) {
    cachedOptions = options
  }
  return cachedOptions
})

// ========================== Column ==========================
const optionColumns = computed<DefaultOptionType[][]>(() => {
  const fieldNames = mergedFieldNames.value
  if (!fieldNames) {
    return []
  }

  const optionList = [mergedOptions.value]
  let currentList = mergedOptions.value

  const fullPathKeys = getFullPathKeys(currentList, fieldNames)

  for (let i = 0; i < activeValueCells.value.length; i += 1) {
    const activeValueCell = activeValueCells.value[i]
    const currentOption = currentList.find(
      (option, index) =>
        (fullPathKeys[index] ? toPathKey(fullPathKeys[index]) : option[fieldNames.value])
        === activeValueCell,
    )

    const subOptions = currentOption?.[fieldNames.children]
    if (!subOptions?.length) {
      break
    }

    currentList = subOptions
    optionList.push(subOptions)
  }

  return optionList
})

// ========================= Keyboard =========================
function onKeyboardSelect(selectValueCells: SingleValueType, option: DefaultOptionType) {
  if (isSelectable(option) && mergedFieldNames.value) {
    onPathSelect(selectValueCells, isLeaf(option, mergedFieldNames.value), true)
  }
}

defineExpose(useKeyboard(
  mergedOptions,
  mergedFieldNames as Ref<InternalFieldNames>,
  activeValueCells,
  onPathOpen,
  onKeyboardSelect,
  {
    direction: toRef(() => props.direction),
    searchValue: toRef(() => props.searchValue || ''),
    toggleOpen: open => props.toggleOpen(open),
    open: toRef(() => props.open),
  },
))

// >>>>> Active Scroll
watch(
  [() => activeValueCells.value, () => props.searchValue],
  () => {
    if (props.searchValue) {
      return
    }
    nextTick(() => {
      for (let i = 0; i < activeValueCells.value.length; i += 1) {
        const cellPath = activeValueCells.value.slice(0, i + 1)
        const cellKeyPath = toPathKey(cellPath as SingleValueType)
        const ele = containerRef.value?.querySelector<HTMLElement>(
          `li[data-path-key="${cellKeyPath.replace(/\\{0,2}"/g, '\\\"')}"]`,
        )
        if (ele) {
          scrollIntoParentView(ele)
        }
      }
    })
  },
  { deep: true },
)

// ======================= Column Path ========================
let pathCache: {
  activeValueCells: LegacyKey[]
  options: DefaultOptionType[]
  open?: boolean
  paths: LegacyKey[][]
} | undefined

/**
 * Value path before each column. When only the active path moved, an unchanged
 * path keeps its reference so that its column can skip the update. Any other
 * render hands out new ones, plain options may have been changed in place.
 */
function getPrevValuePaths(count: number) {
  const cells = activeValueCells.value
  const onlyPathChanged = pathCache?.activeValueCells !== cells
    && pathCache?.options === mergedOptions.value
    && pathCache.open === props.open
  const cachedPaths = (onlyPathChanged && pathCache?.paths) || []

  const paths = Array.from({ length: count }, (_, index) => {
    const path = cells.slice(0, index)
    const cachedPath = cachedPaths[index]
    return cachedPath?.length === path.length && cachedPath.every((cell, i) => cell === path[i])
      ? cachedPath
      : path
  })

  pathCache = { activeValueCells: cells, options: mergedOptions.value, open: props.open, paths }
  return paths
}

// ========================== Render ==========================
const isEmpty = computed(() => !optionColumns.value[0]?.length)

const emptyList = computed<DefaultOptionType[]>(() => [
  {
    [mergedFieldNames.value!.value as 'value']: '__EMPTY__',
    [FIX_LABEL as 'label']: props.notFoundContent,
    disabled: true,
  },
])

// >>>>> Columns
function getColumns() {
  const mergedOptionColumns = isEmpty.value ? [emptyList.value] : optionColumns.value
  const prevValuePaths = getPrevValuePaths(mergedOptionColumns.length)

  return mergedOptionColumns.map((options, index) => ({ options, prevValuePath: prevValuePaths[index] }))
}
</script>

<template>
  <div
    v-if="mergedFieldNames"
    ref="containerRef"
    :class="clsx(`${mergedPrefixCls}-menus`, {
      [`${mergedPrefixCls}-menu-empty`]: isEmpty,
      [`${mergedPrefixCls}-rtl`]: direction === 'rtl',
    })"
  >
    <Column
      v-for="({ options, prevValuePath }, index) in getColumns()"
      :key="index"
      :prefix-cls="mergedPrefixCls"
      :options="options"
      :prev-value-path="prevValuePath"
      :active-value="activeValueCells[index]"
      :multiple="!isEmpty && multiple"
      :on-select="onPathSelect"
      :on-active="onPathOpen"
      :on-toggle-open="toggleOpen"
      :checked-set="checkedSet"
      :half-checked-set="halfCheckedSet"
      :loading-keys="loadingKeys"
      :is-selectable="isSelectable"
      :disabled="disabled"
    />
  </div>
</template>
