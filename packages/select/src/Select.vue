<script setup lang="ts">
import type { VueNode } from '@v-c/util/dist/type'
import type { Ref } from 'vue'
import type { BaseSelectProps, BaseSelectRef } from './BaseSelect/interface'
import type {
  DefaultOptionType,
  DisplayInfoType,
  DisplayValueType,
  DraftValueType,
  LabelInValueType,
  OnActiveValue,
  OnInternalSelect,
  RawValueType,
  SelectProps,
} from './interface'
import type { SelectContextProps } from './SelectContext'
import { isNonNullable } from '@v-c/util'
import useId from '@v-c/util/dist/hooks/useId'
import { useSlotData } from '@v-c/util/dist/hooks/useSlotData'
import isEqual from '@v-c/util/dist/isEqual'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, shallowRef, toRef, useAttrs, useSlots, watch } from 'vue'
import { BaseSelect } from './BaseSelect'
import useCache from './hooks/useCache'
import useFilterOptions from './hooks/useFilterOptions'
import useOptions from './hooks/useOptions'
import useRefFunc from './hooks/useRefFunc'
import useRenderCall from './hooks/useRenderCall'
import useSearchConfig from './hooks/useSearchConfig'
import OptionList from './OptionList.vue'
import { useSelectProvider } from './SelectContext'
import { isComboNoValue, toArray } from './utils/commonUtil'
import { wrapLabel } from './utils/labelUtil'
import { convertChildrenToData } from './utils/legacyUtil'
import { fillFieldNames, flattenOptions, injectPropsWithOption, isMultiple } from './utils/valueUtil'

defineOptions({ name: 'VcSelect', inheritAttrs: false })

const props = withDefaults(defineProps<SelectProps>(), {
  prefixCls: 'vc-select',
  popupMatchSelectWidth: true,
  listHeight: 200,
  listItemHeight: 20,
  backfill: undefined,
  showSearch: undefined,
  autoClearSearchValue: undefined,
  filterOption: undefined,
  defaultActiveFirstOption: undefined,
  virtual: undefined,
  menuItemSelectedIcon: undefined,
  labelInValue: undefined,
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

const OMIT_DOM_PROPS = ['inputValue']

/** Props that BaseSelect gets as they are. The others are bound one by one below. */
const FORWARDED_PROPS = [
  'className',
  'style',
  'tagRender',
  'autoFocus',
  'autoComplete',
  'title',
  'tabIndex',
  'notFoundContent',
  'onClear',
  'maxLength',
  'showScrollBar',
  'choiceTransitionName',
  'disabled',
  'loading',
  'open',
  'defaultOpen',
  'onPopupVisibleChange',
  'getInputElement',
  'getRawInputElement',
  'maxTagTextLength',
  'maxTagCount',
  'maxTagPlaceholder',
  'tokenSeparators',
  'allowClear',
  'prefix',
  'suffixIcon',
  'suffix',
  'clearIcon',
  'removeIcon',
  'animation',
  'transitionName',
  'popupStyle',
  'popupClassName',
  'popupRender',
  'popupAlign',
  'placement',
  'builtinPlacements',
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

function isRawValue(value: DraftValueType): value is RawValueType {
  return !value || typeof value !== 'object'
}

const attrs = useAttrs()
const slots = useSlots()

const baseSelectRef = shallowRef<BaseSelectRef | null>(null)

// Expose
defineExpose({
  focus: (options?: FocusOptions) => baseSelectRef.value?.focus(options),
  blur: () => baseSelectRef.value?.blur(),
  scrollTo: (arg: any) => baseSelectRef.value?.scrollTo?.(arg),
})

const mergedId = useId(props.id)
const multiple = computed(() => isMultiple(props.mode as any))

// =========================== Search ===========================
const [mergedShowSearch, searchConfig] = useSearchConfig(
  toRef(props, 'showSearch'),
  {
    filterOption: toRef(props, 'filterOption'),
    searchValue: toRef(props, 'searchValue'),
    optionFilterProp: toRef(props, 'optionFilterProp'),
    filterSort: toRef(props, 'filterSort'),
    onSearch: toRef(props, 'onSearch'),
    autoClearSearchValue: toRef(props, 'autoClearSearchValue'),
  },
  toRef(props, 'mode'),
)

const normalizedOptionFilterProps = computed<string[]>(() => {
  const prop = searchConfig.value?.optionFilterProp
  if (!prop)
    return []
  return Array.isArray(prop) ? prop : [prop]
})

const mergedFilterOption = computed(() => {
  if (searchConfig.value.filterOption === undefined && props.mode === 'combobox') {
    return false
  }
  return searchConfig.value.filterOption
})

// ========================= FieldNames =========================
const mergedFieldNames = computed(() =>
  fillFieldNames(props.fieldNames, false),
)

// =========================== Search ===========================
const internalSearchValue = shallowRef(props.searchValue || '')
watch(() => props.searchValue, (val) => {
  if (val !== undefined) {
    internalSearchValue.value = val
  }
})

function setSearchValue(val: string) {
  internalSearchValue.value = val
}

const mergedSearchValue = computed(() => internalSearchValue.value || '')

// =========================== Option ===========================
const callSlot = useRenderCall()
// Options from the children
const { data: childrenOptions, activate: activateChildrenOptions } = useSlotData<any>(slots, convertChildrenToData, 'options')

const mergedOptions = computed<DefaultOptionType[]>(() => {
  if (props.options && props.options.length > 0) {
    return props.options
  }
  return callSlot(() => childrenOptions.value)
})

// Only parsed when a value or the dropdown needs it
const parsedOptions = useOptions(
  mergedOptions,
  childrenOptions,
  mergedFieldNames,
  normalizedOptionFilterProps,
  toRef(props, 'optionLabelProp'),
)

const valueOptions = toRef(() => parsedOptions.value.valueOptions)

// ========================= Wrap Value =========================
function convert2LabelValues(draftValues: DraftValueType): LabelInValueType[] {
  // Convert to array
  const valueList = toArray(draftValues)

  // Convert to labelInValue type
  return valueList.map((val) => {
    let rawValue: RawValueType
    let rawLabel: VueNode
    let rawDisabled: boolean | undefined
    let rawTitle: string | undefined

    // Fill label & value
    if (isRawValue(val)) {
      rawValue = val
    }
    else {
      rawLabel = (val as LabelInValueType).label
      rawValue = (val as LabelInValueType).value
    }

    const option = valueOptions.value.get(rawValue)
    if (option) {
      // Fill missing props
      if (rawLabel === undefined) {
        rawLabel = option?.[props.optionLabelProp || mergedFieldNames.value.label]
      }
      rawDisabled = option?.disabled
      rawTitle = option?.title
    }

    return {
      label: rawLabel,
      value: rawValue,
      key: rawValue,
      disabled: rawDisabled,
      title: rawTitle,
    } as LabelInValueType
  })
}

// =========================== Values ===========================
const innerValue = shallowRef<any>(props.defaultValue)
const internalValue = computed(() => props.value !== undefined ? props.value : innerValue.value)
watch(() => props.value, (val) => {
  innerValue.value = val
})

function setInternalValue(val: any) {
  if (props.value === undefined) {
    innerValue.value = val
  }
}

// Merged value with LabelValueType
const rawLabeledValues = computed(() => {
  const newInternalValue = multiple.value && internalValue.value === null ? [] : internalValue.value
  const values = convert2LabelValues(newInternalValue)

  // combobox no need save value when it's no value (exclude value equal 0)
  if (props.mode === 'combobox' && isComboNoValue(values[0]?.value)) {
    return []
  }

  return values
})

// Fill label with cache to avoid option remove
const [mergedValues, getMixedOption] = useCache(
  rawLabeledValues as Ref<LabelInValueType[]>,
  valueOptions,
)

const callLabelRender = useRenderCall()
const displayValues = computed<DisplayValueType[]>((prevDisplayValues) => {
  // `null` need show as placeholder instead
  // https://github.com/ant-design/ant-design/issues/25057
  if (!props.mode && mergedValues.value.length === 1) {
    const firstValue = mergedValues.value[0]
    if (
      (firstValue.value === null || firstValue.value === '')
      && (firstValue.label === null || firstValue.label === undefined)
    ) {
      return []
    }
  }

  // A tag updates only when it gets another object. Custom renders always get
  // a new one, they may read state that is not reactive.
  const reusable = !props.tagRender && typeof props.removeIcon !== 'function'

  return callLabelRender(() => mergedValues.value.map((item, index) => {
    const displayValue = {
      ...item,
      label: (typeof props.labelRender === 'function' ? wrapLabel(props.labelRender(item)) : item.label) ?? item.value,
    }
    const prevDisplayValue = prevDisplayValues?.[index]
    return reusable && isEqual(prevDisplayValue, displayValue, true) ? prevDisplayValue! : displayValue
  }))
})

/** Convert `displayValues` to raw value type set */
const rawValues = computed(() => new Set(mergedValues.value.map(val => val.value)))

// Sync combobox search value
watch(mergedValues, () => {
  if (props.mode === 'combobox') {
    const strValue = mergedValues.value[0]?.value
    setSearchValue(isNonNullable(strValue) ? String(strValue) : '')
  }
})

// ======================= Display Option =======================
// Create a placeholder item if not exist in `options`
const createTagOption = useRefFunc((val: RawValueType, label?: VueNode) => {
  const mergedLabel = label ?? val
  return {
    [mergedFieldNames.value.value]: val,
    [mergedFieldNames.value.label]: mergedLabel,
  } as DefaultOptionType
})

// Fill tag as option if mode is `tags`
const filledTagOptions = computed(() => {
  if (props.mode !== 'tags') {
    return mergedOptions.value
  }

  // >>> Tag mode
  const cloneOptions = [...mergedOptions.value]

  // Check if value exist in options (include new patch item)
  const existOptions = (val: RawValueType) => valueOptions.value.has(val)

  // Fill current value as option
  ;[...mergedValues.value]
    .sort((a, b) => (a.value < b.value ? -1 : 1))
    .forEach((item) => {
      const val = item.value

      if (!existOptions(val)) {
        cloneOptions.push(createTagOption(val, item.label))
      }
    })

  return cloneOptions
})

const filteredOptions = useFilterOptions(
  filledTagOptions,
  mergedFieldNames,
  mergedSearchValue,
  mergedFilterOption,
  normalizedOptionFilterProps,
)

// Fill options with search value if needed
const filledSearchOptions = computed(() => {
  const hasItemMatchingSearch = (item: any) => {
    if (normalizedOptionFilterProps.value.length) {
      return normalizedOptionFilterProps.value.some((prop: string) => item?.[prop] === mergedSearchValue.value)
    }
    return item?.value === mergedSearchValue.value
  }
  if (
    props.mode !== 'tags'
    || !mergedSearchValue.value
    || filteredOptions.value.some(item => hasItemMatchingSearch(item))
  ) {
    return filteredOptions.value
  }
  // ignore when search value equal select input value
  if (filteredOptions.value.some(
    item => item[mergedFieldNames.value.value] === mergedSearchValue.value,
  )) {
    return filteredOptions.value
  }
  // Skip creating temp tag option if it matches a disabled option value
  if (valueOptions.value.get(mergedSearchValue.value)?.disabled) {
    return filteredOptions.value
  }
  // Fill search value as option
  return [createTagOption(mergedSearchValue.value), ...filteredOptions.value]
})

function sorter(inputOptions: DefaultOptionType[]): DefaultOptionType[] {
  const sortedOptions = [...inputOptions].sort((a, b) =>
    searchConfig.value.filterSort!(a, b, { searchValue: mergedSearchValue.value }),
  )
  return sortedOptions.map((item) => {
    if (Array.isArray(item.options)) {
      return {
        ...item,
        options: item.options.length > 0 ? sorter(item.options) : item.options,
      }
    }
    return item
  })
}

const orderedFilteredOptions = computed(() => {
  if (!searchConfig.value.filterSort) {
    return filledSearchOptions.value
  }

  return sorter(filledSearchOptions.value)
})

const displayOptions = computed(() =>
  flattenOptions(orderedFilteredOptions.value, {
    fieldNames: mergedFieldNames.value,
    childrenAsData: false,
  }),
)

// =========================== Change ===========================
function triggerChange(values: DraftValueType) {
  const labeledValues = convert2LabelValues(values)
  const prevValues = mergedValues.value
  setInternalValue(labeledValues)
  const onChange = props.onChange

  if (
    onChange
    // Trigger event only when value changed
    && (labeledValues.length !== prevValues.length
      || labeledValues.some((newVal, index) => prevValues[index]?.value !== newVal?.value))
  ) {
    const returnValues = props.labelInValue
      ? labeledValues.map(({ label: l, value: v }) => ({ label: l, value: v }))
      : labeledValues.map(v => v.value)

    const returnOptions = labeledValues.map(v =>
      injectPropsWithOption(getMixedOption(v.value)),
    )

    onChange(
      // Value
      multiple.value ? returnValues : returnValues[0],
      // Option
      multiple.value ? returnOptions : returnOptions[0],
    )
  }
}

// ======================= Accessibility ========================
const activeValue = shallowRef<string | null>(null)
const accessibilityIndex = shallowRef(0)
const onActiveValue: OnActiveValue = (active, index, { source = 'keyboard' } = {}) => {
  accessibilityIndex.value = index

  if (props.backfill && props.mode === 'combobox' && active !== null && source === 'keyboard') {
    activeValue.value = String(active)
  }

  props.onActive?.(active)
}

// ========================= OptionList =========================
function triggerSelect(val: RawValueType, selected: boolean, type?: DisplayInfoType) {
  const getSelectEnt = (): [RawValueType | LabelInValueType, DefaultOptionType] => {
    const option = getMixedOption(val)
    return [
      props.labelInValue
        ? {
            label: option?.[mergedFieldNames.value.label],
            value: val,
          }
        : val,
      injectPropsWithOption(option) as DefaultOptionType,
    ]
  }

  if (selected && props.onSelect) {
    const [wrappedValue, option] = getSelectEnt()
    props.onSelect(wrappedValue, option)
  }
  else if (!selected && props.onDeselect && type !== 'clear') {
    const [wrappedValue, option] = getSelectEnt()
    props.onDeselect(wrappedValue, option)
  }
}

// Used for OptionList selection
const onInternalSelect = useRefFunc<OnInternalSelect>((val, info) => {
  let cloneValues: (RawValueType | DisplayValueType)[]

  // Single mode always trigger select only with option list
  const mergedSelect = multiple.value ? info.selected : true

  if (mergedSelect) {
    cloneValues = multiple.value ? [...mergedValues.value, val] : [val]
  }
  else {
    cloneValues = mergedValues.value.filter(v => v.value !== val)
  }

  triggerChange(cloneValues)
  triggerSelect(val, mergedSelect)

  // Clean search value if single or configured
  if (props.mode === 'combobox') {
    activeValue.value = ''
  }
  else if (!multiple.value || searchConfig.value.autoClearSearchValue) {
    setSearchValue('')
    activeValue.value = ''
  }
})

// ======================= Display Change =======================
// BaseSelect display values change
const onDisplayValuesChange: BaseSelectProps['onDisplayValuesChange'] = (nextValues, info) => {
  triggerChange(nextValues)
  const { type, values } = info

  if (type === 'remove' || type === 'clear') {
    values.forEach((item) => {
      triggerSelect(item.value!, false, type)
    })
  }
}

// =========================== Search ===========================
const onInternalSearch: BaseSelectProps['onSearch'] = (searchText, info) => {
  setSearchValue(searchText)
  activeValue.value = null

  // [Submit] Tag mode should flush input
  if (info.source === 'submit') {
    const formatted = (searchText || '').trim()
    // prevent empty tags from appearing when you click the Enter button
    if (formatted) {
      // Skip disabled options in tags mode
      if (valueOptions.value.get(formatted)?.disabled) {
        setSearchValue('')
        return
      }
      const newRawValues = Array.from(new Set<RawValueType>([...rawValues.value, formatted]))
      triggerChange(newRawValues)
      triggerSelect(formatted, true)
      setSearchValue('')
    }

    return
  }

  if (info.source !== 'blur') {
    if (props.mode === 'combobox') {
      triggerChange(searchText)
    }

    searchConfig.value.onSearch?.(searchText)
  }
}

const onInternalSearchSplit: BaseSelectProps['onSearchSplit'] = (words) => {
  let patchValues: RawValueType[] = words

  if (props.mode !== 'tags') {
    patchValues = words
      .map((word) => {
        const opt = parsedOptions.value.labelOptions.get(word)
        return opt?.[mergedFieldNames.value.value] as RawValueType
      })
      .filter(val => val !== undefined)
  }

  // Filter out disabled option values in tags mode
  if (props.mode === 'tags') {
    patchValues = patchValues.filter(val => !valueOptions.value.get(val)?.disabled)
  }

  const newRawValues = Array.from(new Set<RawValueType>([...rawValues.value, ...patchValues]))
  triggerChange(newRawValues)
  newRawValues.forEach((newRawValue) => {
    triggerSelect(newRawValue, true)
  })
}

// ========================== Context ===========================
// Getters, so that a consumer only updates with what it uses
useSelectProvider(shallowRef<SelectContextProps>({
  get options() { return parsedOptions.value.options },
  get flattenOptions() { return displayOptions.value },
  onActiveValue,
  get defaultActiveFirstOption() { return props.defaultActiveFirstOption ?? props.mode !== 'combobox' },
  onSelect: onInternalSelect,
  get menuItemSelectedIcon() { return props.menuItemSelectedIcon },
  get rawValues() { return rawValues.value },
  get fieldNames() { return mergedFieldNames.value },
  get virtual() { return props.virtual !== false && props.popupMatchSelectWidth !== false },
  get direction() { return props.direction },
  get listHeight() { return props.listHeight },
  get listItemHeight() { return props.listItemHeight },
  childrenAsData: false,
  get maxCount() { return props.maxCount },
  get optionRender() { return props.optionRender },
  get classNames() { return props.classNames },
  get styles() { return props.styles },
}))

// =========================== Render ===========================
// Only what is set: BaseSelect normalises every key that it receives, and Vue takes a key that
// goes for one that comes as no change if the new one is `undefined`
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
  return result
})

/** Read first by the template, which the children may be read from only then. */
function getForwardedProps(): Record<string, any> & { OptionList: any } {
  activateChildrenOptions()
  return forwardedProps.value as any
}
</script>

<template>
  <BaseSelect
    v-bind="getForwardedProps()"
    :id="mergedId"
    ref="baseSelectRef"
    :placeholder="placeholder"
    :prefix-cls="prefixCls"
    :omit-dom-props="OMIT_DOM_PROPS"
    :mode="mode"
    :class-names="classNames"
    :styles="styles"
    :display-values="displayValues"
    :on-display-values-change="onDisplayValuesChange"
    :max-count="maxCount"
    :direction="direction"
    :show-search="mergedShowSearch"
    :search-value="mergedSearchValue"
    :on-search="onInternalSearch"
    :auto-clear-search-value="searchConfig.autoClearSearchValue"
    :on-search-split="onInternalSearchSplit"
    :popup-match-select-width="popupMatchSelectWidth"
    :empty-options="!orderedFilteredOptions.length"
    :active-value="activeValue || undefined"
    :active-descendant-id="accessibilityIndex >= 0 ? `${mergedId}_list_${accessibilityIndex}` : undefined"
  />
</template>
