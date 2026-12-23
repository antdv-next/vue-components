<script setup lang="ts">
import type { BaseSelectProps, BaseSelectRef, DisplayValueType } from '@v-c/select'
import type { VueNode } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { CascaderProps, DefaultOptionType, InternalValueType, SingleValueType } from './interface'
import { BaseSelect } from '@v-c/select'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import useId from '@v-c/util/dist/hooks/useId'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, shallowRef, toRef, useAttrs, useSlots, watch } from 'vue'
import { useCascaderProvider } from './context'
import useContextValue from './hooks/useContextValue'
import useDisplayValues from './hooks/useDisplayValues'
import useMissingValues from './hooks/useMissingValues'
import useOptions from './hooks/useOptions'
import useRawInputElement from './hooks/useRawInputElement'
import useSearchConfig from './hooks/useSearchConfig'
import useSearchOptions from './hooks/useSearchOptions'
import useSelect from './hooks/useSelect'
import useValues from './hooks/useValues'
import OptionList from './OptionList/index.vue'
import { fillFieldNames, SHOW_PARENT, toPathKeys, toRawValues } from './utils/commonUtil'
import { formatStrategyValues, toPathOptionsList } from './utils/treeUtil'
import { warningNullOptions } from './utils/warningPropsUtil'

defineOptions({ inheritAttrs: false })

// `checkable` takes a boolean or a custom checkbox node; spell `Multiple` out so
// the runtime prop type is not narrowed to the `false` default.
const props = withDefaults(defineProps<CascaderProps<DefaultOptionType, keyof DefaultOptionType, boolean | VueNode>>(), {
  prefixCls: 'vc-cascader',
  expandIcon: '>',
  showCheckedStrategy: SHOW_PARENT,
  popupMatchSelectWidth: false,
  // Tell "not passed" from `false`
  changeOnSelect: undefined,
  checkable: undefined,
  checkStrictly: undefined,
  autoClearSearchValue: undefined,
  showSearch: undefined,
  loadingIcon: undefined,
  style: undefined,
  autoFocus: undefined,
  placeholder: undefined,
  notFoundContent: undefined,
  showScrollBar: undefined,
  disabled: undefined,
  loading: undefined,
  open: undefined,
  defaultOpen: undefined,
  maxTagPlaceholder: undefined,
  allowClear: undefined,
  prefix: undefined,
  suffixIcon: undefined,
  suffix: undefined,
  clearIcon: undefined,
  removeIcon: undefined,
})

/** Props that BaseSelect gets as they are. The others are bound one by one below. */
const FORWARDED_PROPS = [
  'className',
  'style',
  'tagRender',
  'direction',
  'autoFocus',
  'autoComplete',
  'placeholder',
  'maxCount',
  'title',
  'tabIndex',
  'notFoundContent',
  'onClear',
  'maxLength',
  'showScrollBar',
  'choiceTransitionName',
  'disabled',
  'loading',
  'defaultOpen',
  'getInputElement',
  'maxTagTextLength',
  'maxTagCount',
  'maxTagPlaceholder',
  'allowClear',
  'prefix',
  'suffixIcon',
  'suffix',
  'clearIcon',
  'removeIcon',
  'animation',
  'transitionName',
  'popupRender',
  'popupAlign',
  'getPopupContainer',
  'showAction',
  'onBlur',
  'onFocus',
  'onKeyUp',
  'onKeyDown',
  'onMouseDown',
  'onPopupScroll',
  'onInputKeyDown',
  'onMouseEnter',
  'onMouseLeave',
  'onClick',
  'components',
] as const

const attrs = useAttrs()
const slots = useSlots()

const baseSelectRef = shallowRef<BaseSelectRef | null>(null)

defineExpose({
  focus: (options?: FocusOptions) => baseSelectRef.value?.focus(options),
  blur: () => baseSelectRef.value?.blur(),
  nativeElement: computed(() => baseSelectRef.value?.nativeElement),
})

const mergedId = useId(props.id)
const multiple = computed(() => !!props.checkable)
const checkStrictly = toRef(() => !!props.checkStrictly)

// =========================== Values ===========================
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

// =========================== Search ===========================
const [mergedShowSearch, searchConfig] = useSearchConfig(
  toRef(() => props.showSearch),
  computed(() => ({
    autoClearSearchValue: props.autoClearSearchValue,
    searchValue: props.searchValue,
    onSearch: props.onSearch,
  })),
)

const mergedAutoClearSearchValue = toRef(() => searchConfig.value.autoClearSearchValue !== false)
const mergedShowCheckedStrategy = toRef(() => props.showCheckedStrategy ?? SHOW_PARENT)

const [internalSearchValue, setSearchValue] = useControlled(() => searchConfig.value.searchValue, '')
const mergedSearchValue = computed(() => internalSearchValue.value || '')

const onInternalSearch: BaseSelectProps['onSearch'] = (searchText, info) => {
  setSearchValue(searchText)
  if (info.source !== 'blur') {
    searchConfig.value.onSearch?.(searchText)
  }
}

const searchOptions = useSearchOptions(
  mergedSearchValue,
  mergedOptions,
  mergedFieldNames,
  toRef(() => props.popupPrefixCls || props.prefixCls || 'vc-cascader'),
  searchConfig,
  toRef(() => !!props.changeOnSelect || multiple.value),
)

// =========================== Values ===========================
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

const deDuplicatedValues = computed(() => {
  // Nothing to deduplicate. Save parsing the entities of the whole options.
  if (checkedValues.value.length <= (multiple.value ? 0 : 1)) {
    return [...missingCheckedValues.value, ...checkedValues.value]
  }

  const checkedKeys = toPathKeys(checkedValues.value)
  const deduplicateKeys = props.checkStrictly
    ? checkedKeys
    : formatStrategyValues(
        checkedKeys,
        getPathKeyEntities,
        mergedShowCheckedStrategy.value,
      )

  return [...missingCheckedValues.value, ...getValueByKeyPath(deduplicateKeys)]
})

const displayValues = useDisplayValues(
  deDuplicatedValues,
  mergedOptions,
  mergedFieldNames,
  multiple,
  toRef(() => props.displayRender),
)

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
  if (!multiple.value || mergedAutoClearSearchValue.value) {
    setSearchValue('')
  }

  handleSelection(valuePath)
}

// Display Value change logic
const onDisplayValuesChange: BaseSelectProps['onDisplayValuesChange'] = (_, info) => {
  if (info.type === 'clear') {
    triggerChange([])
    return
  }

  // Cascader do not support `add` type. Only support `remove`
  const { valueCells } = info.values[0] as DisplayValueType & { valueCells: SingleValueType }
  onInternalSelect(valueCells)
}

function onInternalPopupVisibleChange(nextVisible: boolean) {
  props.onPopupVisibleChange?.(nextVisible)
}

// ========================== Warning ===========================
if (process.env.NODE_ENV !== 'production') {
  warningNullOptions(mergedOptions.value, mergedFieldNames.value)
}

// ========================== Context ===========================
useCascaderProvider(useContextValue({
  get classNames() { return props.classNames },
  get styles() { return props.styles },
  get options() { return mergedOptions.value },
  get fieldNames() { return mergedFieldNames.value },
  get values() { return checkedValues.value },
  get halfValues() { return halfCheckedValues.value },
  get changeOnSelect() { return props.changeOnSelect },
  onSelect: onInternalSelect,
  get checkable() { return props.checkable },
  get searchOptions() { return searchOptions.value },
  get popupPrefixCls() { return props.popupPrefixCls },
  get loadData() { return props.loadData },
  get expandTrigger() { return props.expandTrigger },
  get expandIcon() { return props.expandIcon },
  get loadingIcon() { return props.loadingIcon },
  get popupMenuColumnStyle() { return props.popupMenuColumnStyle },
  get optionRender() { return props.optionRender },
}))

// =========================== Render ===========================
const emptyOptions = computed(() => {
  const currentOptions = mergedSearchValue.value ? searchOptions.value : mergedOptions.value
  return !currentOptions.length
})

const mergedPopupStyle = computed<CSSProperties>(() => ({
  ...((mergedSearchValue.value && searchConfig.value.matchInputWidth) || emptyOptions.value
    ? {}
    : { minWidth: 'auto' }),
  ...props.popupStyle,
}))

const getRawInputElement = useRawInputElement(slots)

const forwardedProps = computed(() => {
  // Reading a key is what tracks `attrs` in the Virtual DOM, listing them is not
  void attrs.class
  // `OptionList` has no hyphenated name for the template
  const result: Record<string, any> = pickDefined({ ...attrs, OptionList })
  FORWARDED_PROPS.forEach((key) => {
    if (props[key] !== undefined) {
      result[key] = props[key]
    }
  })
  return result as Record<string, any> & { OptionList: any }
})
</script>

<template>
  <BaseSelect
    v-bind="forwardedProps"
    :id="mergedId"
    ref="baseSelectRef"
    :prefix-cls="prefixCls ?? 'vc-cascader'"
    :auto-clear-search-value="mergedAutoClearSearchValue"
    :popup-match-select-width="popupMatchSelectWidth ?? false"
    :class-names="classNames"
    :styles="styles"
    :popup-style="mergedPopupStyle"
    :display-values="displayValues"
    :on-display-values-change="onDisplayValuesChange"
    :mode="multiple ? 'multiple' : undefined"
    :search-value="mergedSearchValue"
    :on-search="onInternalSearch"
    :show-search="mergedShowSearch"
    :empty-options="emptyOptions"
    :open="open"
    :popup-class-name="popupClassName"
    :placement="placement"
    :builtin-placements="builtinPlacements"
    :on-popup-visible-change="onInternalPopupVisibleChange"
    :get-raw-input-element="getRawInputElement()"
  />
</template>
