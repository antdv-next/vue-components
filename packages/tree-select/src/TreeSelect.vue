<script setup lang="ts">
import type { BaseSelectRef } from '@v-c/select'
import type { DataNode, DefaultValueType, Key, LabeledValueType, SafeKey, SelectSource, TreeSelectProps } from './interface'
import type { LegacyContextProps } from './LegacyContext'
import type { TreeSelectContextProps } from './TreeSelectContext'
import { BaseSelect } from '@v-c/select'
import { conductCheck } from '@v-c/tree/dist/utils/conductUtil.js'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import useId from '@v-c/util/dist/hooks/useId'
import { useSlotData } from '@v-c/util/dist/hooks/useSlotData'
import pickDefined from '@v-c/util/dist/pickDefined'
import { computed, shallowRef, useAttrs, useSlots, watch } from 'vue'
import useCache from './hooks/useCache'
import useCheckedKeys from './hooks/useCheckedKeys'
import useDataEntities from './hooks/useDataEntities'
import useFilterTreeData from './hooks/useFilterTreeData'
import useNodeTitle from './hooks/useNodeTitle'
import useRefFunc from './hooks/useRefFunc'
import useSearchConfig from './hooks/useSearchConfig'
import useTreeData from './hooks/useTreeData'
import { useLegacyProvider } from './LegacyContext'
import OptionList from './OptionList.vue'
import { useTreeSelectProvider } from './TreeSelectContext'
import { convertChildrenToData, fillAdditionalInfo, fillLegacyProps } from './utils/legacyUtil'
import { formatStrategyValues, SHOW_ALL, SHOW_CHILD } from './utils/strategyUtil'
import { fillFieldNames, isNil, toArray } from './utils/valueUtil'
import warningProps from './utils/warningPropsUtil'

defineOptions({ name: 'TreeSelect', inheritAttrs: false })

const props = withDefaults(defineProps<TreeSelectProps>(), {
  prefixCls: 'vc-tree-select',
  listHeight: 200,
  listItemHeight: 20,
  listItemScrollOffset: 0,
  popupMatchSelectWidth: true,
  showSearch: undefined,
  autoClearSearchValue: undefined,
  filterTreeNode: undefined,
  multiple: undefined,
  treeCheckable: undefined,
  treeCheckStrictly: undefined,
  labelInValue: undefined,
  treeDataSimpleMode: undefined,
  treeDefaultExpandAll: undefined,
  treeExpandAction: undefined,
  virtual: undefined,
  treeLine: undefined,
  treeIcon: undefined,
  showTreeIcon: undefined,
  switcherIcon: undefined,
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
  'onInputKeyDown',
  'onMouseEnter',
  'onMouseLeave',
  'onClick',
  'components',
] as const

function isRawValue(value: SafeKey | LabeledValueType): value is SafeKey {
  return !value || typeof value !== 'object'
}

const attrs = useAttrs()
const slots = useSlots()

const baseSelectRef = shallowRef<BaseSelectRef | null>(null)

defineExpose({
  focus: (options?: FocusOptions) => baseSelectRef.value?.focus(options),
  blur: () => baseSelectRef.value?.blur(),
  scrollTo: (arg: any) => baseSelectRef.value?.scrollTo?.(arg),
})

const mergedId = useId(props.id)

const treeConduction = computed(() => !!props.treeCheckable && !props.treeCheckStrictly)
const mergedCheckable = computed(() => props.treeCheckable || props.treeCheckStrictly)
const mergedLabelInValue = computed(() => !!props.treeCheckStrictly || !!props.labelInValue)
const mergedMultiple = computed(() => !!mergedCheckable.value || !!props.multiple)

const searchProps = computed(() => ({
  searchValue: props.searchValue,
  inputValue: props.inputValue,
  onSearch: props.onSearch,
  autoClearSearchValue: props.autoClearSearchValue,
  filterTreeNode: props.filterTreeNode,
  treeNodeFilterProp: props.treeNodeFilterProp,
}))

const [mergedShowSearch, searchConfig] = useSearchConfig(
  computed(() => props.showSearch),
  searchProps,
)

const mergedTreeNodeFilterProp = computed(() => searchConfig.value.treeNodeFilterProp || 'value')
const mergedAutoClearSearchValue = computed(() => searchConfig.value.autoClearSearchValue !== false)

const internalValue = shallowRef(props?.value ?? props?.defaultValue)
watch(() => props.value, () => {
  internalValue.value = props?.value
})
function setInternalValue(val: any) {
  internalValue.value = val
}
const mergedShowCheckedStrategy = computed(() => {
  if (!props.treeCheckable) {
    return SHOW_ALL
  }
  return props.showCheckedStrategy || SHOW_CHILD
})

// ========================== Warning ===========================
if (process.env.NODE_ENV !== 'production') {
  warningProps(props as any)
}

// ========================= FieldNames =========================
const mergedFieldNames = computed(() => fillFieldNames(props.fieldNames))

// =========================== Search ===========================
const [internalSearchValue, setSearchValue] = useControlled<string>(() => searchConfig.value.searchValue, '')

const mergedSearchValue = computed(() => internalSearchValue.value || '')

function onInternalSearch(searchText: string) {
  setSearchValue(searchText)
  searchConfig.value.onSearch?.(searchText)
}

// ============================ Data ============================
const { data: slotTreeData, activate: activateSlotTreeData } = useSlotData<DataNode>(slots, convertChildrenToData)

const mergedSourceTreeData = computed<DataNode[]>(() => {
  if (props.treeData !== undefined) {
    return props.treeData as any
  }
  return slotTreeData.value
})

const mergedTreeData = useTreeData(
  mergedSourceTreeData,
  computed(() => props.treeDataSimpleMode),
)

const { keyEntities, valueEntities } = useDataEntities(mergedTreeData, mergedFieldNames)

function splitRawValues(newRawValues: SafeKey[]) {
  const missingRawValues: SafeKey[] = []
  const existRawValues: SafeKey[] = []

  // Keep missing value in the cache
  newRawValues.forEach((val) => {
    if (valueEntities.value.has(val)) {
      existRawValues.push(val)
    }
    else {
      missingRawValues.push(val)
    }
  })

  return { missingRawValues, existRawValues }
}

const filteredTreeData = useFilterTreeData(
  mergedTreeData,
  mergedSearchValue,
  {
    fieldNames: mergedFieldNames as any,
    treeNodeFilterProp: mergedTreeNodeFilterProp,
    filterTreeNode: computed(() => searchConfig.value.filterTreeNode),
  },
)

// =========================== Label ============================
const { renderTitle, toLabel } = useNodeTitle(() => props.treeTitleRender)

function getLabel(item: DataNode) {
  if (!item) {
    return
  }

  if (props.treeNodeLabelProp) {
    return (item as any)[props.treeNodeLabelProp]
  }

  const titleList = (mergedFieldNames.value as any)._title as string[]

  for (let i = 0; i < titleList.length; i += 1) {
    const title = (item as any)[titleList[i]]
    if (title !== undefined) {
      return toLabel(title, item)
    }
  }
}

// ========================= Wrap Value =========================
function toLabeledValues(draftValues: DefaultValueType) {
  const values = toArray(draftValues as any)

  return values.map((val) => {
    if (isRawValue(val as any)) {
      return { value: val }
    }
    return val
  })
}

/** Index labeled values by `value`, the first one wins */
function toValueMap(labeledValues: LabeledValueType[]) {
  const valueMap = new Map<LabeledValueType['value'], LabeledValueType>()
  labeledValues.forEach((item) => {
    if (!valueMap.has(item.value)) {
      valueMap.set(item.value, item)
    }
  })
  return valueMap
}

function convert2LabelValues(draftValues: DefaultValueType) {
  const values = toLabeledValues(draftValues)
  let currentValueMap: ReturnType<typeof toValueMap> | undefined

  return values.map((item: any) => {
    let { label: rawLabel } = item
    const { value: rawValue, halfChecked: rawHalfChecked } = item

    let rawDisabled: boolean | undefined

    const entity = valueEntities.value.get(rawValue)

    // Fill missing label & status
    if (entity) {
      rawLabel = props.treeTitleRender
        ? renderTitle(entity.node as any)
        : (rawLabel ?? getLabel(entity.node as any))
      rawDisabled = (entity.node as any).disabled
    }
    else if (rawLabel === undefined) {
      // We try to find in current `labelInValue` value
      currentValueMap ||= toValueMap(toLabeledValues(internalValue.value) as LabeledValueType[])
      rawLabel = currentValueMap.get(rawValue)?.label
    }

    return {
      label: rawLabel,
      value: rawValue,
      halfChecked: rawHalfChecked,
      disabled: rawDisabled,
    }
  })
}

// =========================== Values ===========================
const rawMixedLabeledValues = computed<LabeledValueType[]>(() =>
  toLabeledValues(internalValue.value === null ? [] as any : internalValue.value),
)

const rawLabeledValues = computed<LabeledValueType[]>(() =>
  rawMixedLabeledValues.value.filter((item: any) => !item.halfChecked),
)

const rawHalfLabeledValues = computed<LabeledValueType[]>(() =>
  rawMixedLabeledValues.value.filter((item: any) => !!item.halfChecked),
)

const rawValues = computed(() => rawLabeledValues.value.map(item => item.value))

const [rawCheckedValues, rawHalfCheckedValues] = useCheckedKeys(
  rawLabeledValues,
  rawHalfLabeledValues,
  treeConduction,
  keyEntities as any,
)

const displayValues = computed<LabeledValueType[]>(() => {
  const displayKeys = formatStrategyValues(
    rawCheckedValues.value as SafeKey[],
    mergedShowCheckedStrategy.value,
    keyEntities.value as any,
    mergedFieldNames.value as any,
  )

  const values = displayKeys.map(key =>
    (keyEntities.value as any)[String(key)]?.node?.[(mergedFieldNames.value as any).value] ?? key,
  )

  const rawValueMap = toValueMap(rawLabeledValues.value)

  const labeledValues = values.map((val) => {
    const targetItem = rawValueMap.get(val)
    let label
    if (props.labelInValue) {
      label = targetItem?.label
    }
    // A node of the tree is rendered below
    else if (targetItem && !valueEntities.value.has(val)) {
      label = renderTitle(targetItem as any)
    }
    return {
      value: val,
      label,
    }
  })

  const rawDisplayValues = convert2LabelValues(labeledValues as any)
  const firstVal = rawDisplayValues[0] as any

  if (!mergedMultiple.value && firstVal && isNil(firstVal.value) && isNil(firstVal.label)) {
    return []
  }

  // A node of the tree without a label shows its value. For the values missing in the tree,
  // `useCache` has to see that there is no label.
  return rawDisplayValues.map((item: any) => ({
    ...item,
    label: item.label ?? (valueEntities.value.has(item.value) ? item.value : undefined),
  }))
})

function hasCustomTag() {
  return typeof props.tagRender === 'function' || typeof props.removeIcon === 'function'
}

// A tag updates only when it gets another object. Custom renders always get
// a new one, they may read state that is not reactive.
const [cachedDisplayValues] = useCache(displayValues, () => !hasCustomTag())

// ========================== MaxCount ==========================
const mergedMaxCount = computed(() => {
  if (
    mergedMultiple.value
    && (mergedShowCheckedStrategy.value === SHOW_CHILD || props.treeCheckStrictly || !props.treeCheckable)
  ) {
    return props.maxCount
  }
  return null
})

// =========================== Change ===========================
const triggerChange = useRefFunc(
  (
    newRawValues: SafeKey[],
    extra: { triggerValue?: SafeKey, selected?: boolean },
    source: SelectSource,
  ) => {
    const formattedKeyList = formatStrategyValues(
      newRawValues,
      mergedShowCheckedStrategy.value,
      keyEntities.value as any,
      mergedFieldNames.value as any,
    )

    // Not allow pass with `maxCount`
    if (mergedMaxCount.value && formattedKeyList.length > mergedMaxCount.value) {
      return
    }

    // `onChange` needs the values before this change, `setInternalValue` replaces them at once
    const prevLabeledValues = rawLabeledValues.value
    const prevHalfLabeledValues = rawHalfLabeledValues.value

    const labeledValues = convert2LabelValues(newRawValues as any)
    setInternalValue(labeledValues)

    // Clean up if needed
    if (mergedAutoClearSearchValue.value) {
      setSearchValue('')
    }

    if (props.onChange) {
      let eventValues: SafeKey[] = newRawValues
      if (treeConduction.value) {
        eventValues = formattedKeyList.map((key) => {
          const entity = valueEntities.value.get(key)
          return entity ? (entity.node as any)[(mergedFieldNames.value as any).value] : key
        })
      }

      const { triggerValue, selected } = extra || {
        triggerValue: undefined,
        selected: undefined,
      }

      let returnRawValues: any[] = eventValues

      // We need fill half check back
      if (props.treeCheckStrictly) {
        const halfValues = prevHalfLabeledValues.filter(item => !eventValues.includes(item.value as any))
        returnRawValues = [...returnRawValues, ...halfValues]
      }

      const returnLabeledValues = convert2LabelValues(returnRawValues as any)
      const additionalInfo: any = {
        preValue: prevLabeledValues,
        triggerValue,
      }

      let showPosition = true
      if (props.treeCheckStrictly || (source === 'selection' && !selected)) {
        showPosition = false
      }

      fillAdditionalInfo(
        additionalInfo,
        triggerValue as any,
        newRawValues,
        mergedTreeData.value,
        showPosition,
        mergedFieldNames.value as any,
      )

      if (mergedCheckable.value) {
        additionalInfo.checked = selected
      }
      else {
        additionalInfo.selected = selected
      }

      const returnValues = mergedLabelInValue.value
        ? returnLabeledValues
        : returnLabeledValues.map((item: any) => item.value)

      props.onChange(
        mergedMultiple.value ? returnValues : returnValues[0],
        mergedLabelInValue.value ? null : returnLabeledValues.map((item: any) => item.label),
        additionalInfo,
      )
    }
  },
)

// ========================== Options ===========================
function onOptionSelect(
  selectedKey: SafeKey,
  { selected, source }: { selected: boolean, source?: SelectSource },
) {
  const entity = (keyEntities.value as any)[String(selectedKey)]
  const node = entity?.node
  const selectedValue = node?.[(mergedFieldNames.value as any).value] ?? selectedKey

  if (!mergedMultiple.value) {
    triggerChange([selectedValue], { selected: true, triggerValue: selectedValue }, 'option')
  }
  else {
    let newRawValues = selected
      ? [...(rawValues.value as any), selectedValue]
      : (rawCheckedValues.value as any).filter((v: any) => v !== selectedValue)

    // Add keys if tree conduction
    if (treeConduction.value) {
      const { missingRawValues, existRawValues } = splitRawValues(newRawValues)
      const keyList = existRawValues.map((val) => {
        const entity = valueEntities.value.get(val)
        return entity ? entity.key : val
      })

      // Conduction by selected or not
      let checkedKeys: Key[]
      if (selected) {
        ;({ checkedKeys } = conductCheck(keyList, true, keyEntities.value as any))
      }
      else {
        ;({ checkedKeys } = conductCheck(
          keyList,
          { checked: false, halfCheckedKeys: rawHalfCheckedValues.value as any },
          keyEntities.value as any,
        ))
      }

      newRawValues = [
        ...missingRawValues,
        ...checkedKeys.map(key =>
          (keyEntities.value as any)[String(key)].node[(mergedFieldNames.value as any).value]),
      ]
    }

    triggerChange(newRawValues, { selected, triggerValue: selectedValue }, source || 'option')
  }

  // Trigger select event
  if (selected || !mergedMultiple.value) {
    props.onSelect?.(selectedValue as any, fillLegacyProps(node))
  }
  else {
    props.onDeselect?.(selectedValue as any, fillLegacyProps(node))
  }
}

// ========================== Dropdown ==========================
function onInternalPopupVisibleChange(open: boolean) {
  props.onPopupVisibleChange?.(open)
}

// ====================== Display Change ========================
const onDisplayValuesChange = useRefFunc((newValues: any[], info: any) => {
  const newRawValues = newValues.map(item => item.value)

  if (info.type === 'clear') {
    triggerChange(newRawValues, {}, 'selection')
    return
  }

  // TreeSelect only have multiple mode which means display change only has remove
  if (info.values.length) {
    onOptionSelect(info.values[0].value, { selected: false, source: 'selection' })
  }
})

// ========================== Context ===========================
// Getters, so that a consumer only updates with what it uses
useTreeSelectProvider(shallowRef<TreeSelectContextProps>({
  get virtual() { return props.virtual },
  get popupMatchSelectWidth() { return props.popupMatchSelectWidth ?? true },
  get listHeight() { return props.listHeight ?? 200 },
  get listItemHeight() { return props.listItemHeight ?? 20 },
  get listItemScrollOffset() { return props.listItemScrollOffset ?? 0 },
  get treeData() { return filteredTreeData.value },
  get fieldNames() { return mergedFieldNames.value as any },
  onSelect: onOptionSelect,
  get treeExpandAction() { return props.treeExpandAction },
  get treeTitleRender() { return props.treeTitleRender },
  get onPopupScroll() { return props.onPopupScroll },
  get leftMaxCount() { return props.maxCount === undefined ? null : props.maxCount - cachedDisplayValues.value.length },
  get leafCountOnly() {
    return mergedShowCheckedStrategy.value === SHOW_CHILD && !props.treeCheckStrictly && !!props.treeCheckable
  },
  get valueEntities() { return valueEntities.value as any },
  get classNames() { return props.classNames },
  get styles() { return props.styles },
}))

useLegacyProvider(shallowRef<LegacyContextProps>({
  get checkable() { return mergedCheckable.value },
  get loadData() { return props.loadData },
  get treeLoadedKeys() { return props.treeLoadedKeys },
  get onTreeLoad() { return props.onTreeLoad },
  get checkedKeys() { return rawCheckedValues.value as any },
  get halfCheckedKeys() { return rawHalfCheckedValues.value as any },
  get treeDefaultExpandAll() { return props.treeDefaultExpandAll },
  get treeExpandedKeys() { return props.treeExpandedKeys as any },
  get treeDefaultExpandedKeys() { return props.treeDefaultExpandedKeys },
  get onTreeExpand() { return props.onTreeExpand },
  get treeIcon() { return props.treeIcon },
  get treeMotion() { return props.treeMotion },
  get showTreeIcon() { return props.showTreeIcon },
  get switcherIcon() { return props.switcherIcon },
  get treeLine() { return props.treeLine },
  get treeNodeFilterProp() { return mergedTreeNodeFilterProp.value },
  get keyEntities() { return keyEntities.value as any },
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
  activateSlotTreeData()
  return forwardedProps.value as any
}
</script>

<template>
  <BaseSelect
    v-bind="getForwardedProps()"
    :id="mergedId"
    ref="baseSelectRef"
    :prefix-cls="prefixCls || 'vc-tree-select'"
    :mode="mergedMultiple ? 'multiple' : undefined"
    :class-names="classNames"
    :styles="styles"
    :display-values="(cachedDisplayValues as any)"
    :on-display-values-change="onDisplayValuesChange"
    :auto-clear-search-value="mergedAutoClearSearchValue"
    :show-search="mergedShowSearch"
    :search-value="mergedSearchValue"
    :on-search="onInternalSearch"
    :empty-options="!mergedTreeData.length"
    :on-popup-visible-change="onInternalPopupVisibleChange"
    :popup-match-select-width="popupMatchSelectWidth ?? true"
  />
</template>
