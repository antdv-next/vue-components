<script setup lang="ts">
import type { VueNode } from '@v-c/util/dist/type'
import type { DefaultOptionType, InternalValueType, PanelProps, SingleValueType } from './interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, isVNode, shallowRef, toRef, watch } from 'vue'
import { useCascaderProvider } from './context'
import useContextValue from './hooks/useContextValue'
import useMissingValues from './hooks/useMissingValues'
import useOptions from './hooks/useOptions'
import useSelect from './hooks/useSelect'
import useValues from './hooks/useValues'
import RawOptionList from './OptionList/List.vue'
import { fillFieldNames, SHOW_PARENT, toRawValues } from './utils/commonUtil'
import { toPathOptionsList } from './utils/treeUtil'

// See Cascader: keep `checkable` as `boolean | VueNode` at runtime.
const props = withDefaults(defineProps<PanelProps<DefaultOptionType, keyof DefaultOptionType, boolean | VueNode>>(), {
  changeOnSelect: undefined,
  checkable: undefined,
  checkStrictly: undefined,
  expandIcon: undefined,
  loadingIcon: undefined,
  style: undefined,
  notFoundContent: undefined,
  disabled: undefined,
})

function noop() {}

const renderNode = useRenderNode()

const mergedPrefixCls = toRef(() => props.prefixCls ?? 'vc-cascader')

// ======================== Multiple ========================
const multiple = toRef(() => !!props.checkable)
const checkStrictly = toRef(() => !!props.checkStrictly)
const mergedShowCheckedStrategy = toRef(() => props.showCheckedStrategy ?? SHOW_PARENT)

// ========================= Values =========================
const internalRawValues = shallowRef(props.value ?? props.defaultValue)
watch(() => props.value, () => {
  internalRawValues.value = props.value
})
function setRawValues(values: InternalValueType) {
  internalRawValues.value = values as any
}

const rawValues = computed(() => toRawValues(internalRawValues.value as any))

// ========================= FieldNames =========================
const mergedFieldNames = computed(() => fillFieldNames(props.fieldNames))

// =========================== Option ===========================
const [mergedOptions, getPathKeyEntities, getValueByKeyPath] = useOptions(
  mergedFieldNames,
  toRef(() => props.options as DefaultOptionType[] | undefined),
)

// ========================= Values =========================
const getMissingValues = useMissingValues(mergedOptions, mergedFieldNames)

// Fill `rawValues` with checked conduction values
const valuesInfo = useValues(
  multiple,
  checkStrictly,
  rawValues,
  getPathKeyEntities,
  getValueByKeyPath,
  getMissingValues,
)

const checkedValues = toRef(() => valuesInfo.value[0])
const halfCheckedValues = toRef(() => valuesInfo.value[1])
const missingCheckedValues = toRef(() => valuesInfo.value[2])

// =========================== Change ===========================
function triggerChange(nextValues: InternalValueType) {
  setRawValues(nextValues)

  // Save perf if no need trigger event
  if (props.onChange) {
    const nextRawValues = toRawValues(nextValues)

    const valueOptions = toPathOptionsList(nextRawValues, mergedOptions.value, mergedFieldNames.value)
      .map(pathOptions => pathOptions.map(valueOpt => valueOpt.option))

    const triggerValues = multiple.value ? nextRawValues : nextRawValues[0]
    const triggerOptions = multiple.value ? valueOptions : valueOptions[0]

    props.onChange(triggerValues as any, triggerOptions as any)
  }
}

// =========================== Select ===========================
const handleSelection = useSelect(
  multiple,
  checkStrictly,
  triggerChange,
  checkedValues,
  halfCheckedValues,
  missingCheckedValues,
  getPathKeyEntities,
  getValueByKeyPath,
  mergedShowCheckedStrategy,
)

function onInternalSelect(valuePath: SingleValueType) {
  handleSelection(valuePath)
}

// ======================== Context =========================
const NO_OPTIONS: DefaultOptionType[] = []

useCascaderProvider(useContextValue({
  get options() { return mergedOptions.value },
  get fieldNames() { return mergedFieldNames.value },
  get values() { return checkedValues.value },
  get halfValues() { return halfCheckedValues.value },
  get changeOnSelect() { return props.changeOnSelect },
  onSelect: onInternalSelect,
  get checkable() { return props.checkable },
  searchOptions: NO_OPTIONS,
  get loadData() { return props.loadData },
  get expandTrigger() { return props.expandTrigger },
  get expandIcon() { return props.expandIcon !== undefined ? props.expandIcon : '>' },
  get loadingIcon() { return props.loadingIcon },
  get optionRender() { return props.optionRender },
}))

// ========================= Render =========================
const isEmpty = computed(() => !mergedOptions.value.length)

function getEmptyContent() {
  return props.notFoundContent ?? 'Not Found'
}

/** The condition would give the node of the user another key. */
function getEmptyKey() {
  const content = getEmptyContent()
  return isVNode(content) ? content.key ?? undefined : undefined
}
</script>

<template>
  <div
    :class="clsx(`${mergedPrefixCls}-panel`, {
      [`${mergedPrefixCls}-panel-rtl`]: direction === 'rtl',
      [`${mergedPrefixCls}-panel-empty`]: isEmpty,
    }, className)"
    :style="style"
  >
    <RawOptionList
      v-if="!isEmpty"
      :prefix-cls="mergedPrefixCls"
      search-value=""
      :multiple="multiple"
      :toggle-open="noop"
      open
      :direction="direction"
      :disabled="disabled"
    />
    <component :is="renderNode(getEmptyContent())" v-else :key="getEmptyKey()" />
  </div>
</template>
