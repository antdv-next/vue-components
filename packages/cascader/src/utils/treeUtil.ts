import type { GetEntities } from '../hooks/useEntities'
import type {
  DefaultOptionType,
  InternalFieldNames,
  LegacyKey,
  ShowCheckedStrategy,
  SingleValueType,
} from '../interface'
import { SHOW_CHILD } from './commonUtil'

export function formatStrategyValues(
  pathKeys: LegacyKey[],
  getKeyPathEntities: GetEntities,
  showCheckedStrategy?: ShowCheckedStrategy,
) {
  const valueSet = new Set(pathKeys)
  const keyPathEntities = getKeyPathEntities()

  return pathKeys.filter((key) => {
    const entity = keyPathEntities[key]
    const parent = entity ? entity.parent : null
    const children = entity ? entity.children : null

    if (entity && entity.node.disabled) {
      return true
    }

    return showCheckedStrategy === SHOW_CHILD
      ? !(children && children.some(child => child.key && valueSet.has(child.key as LegacyKey)))
      : !(parent && !parent.node.disabled && valueSet.has(parent.key as LegacyKey))
  })
}

/** Index of the first option of every value, for each list of siblings */
type OptionIndexes = Map<DefaultOptionType[], Map<unknown, number>>

function getOptionIndex(
  options: DefaultOptionType[],
  value: SingleValueType[number],
  valueField: string,
  optionIndexes: OptionIndexes,
) {
  let indexes = optionIndexes.get(options)
  if (!indexes) {
    indexes = new Map()
    options.forEach((option, index) => {
      const val = option[valueField]
      if (!indexes!.has(val)) {
        indexes!.set(val, index)
      }
    })
    optionIndexes.set(options, indexes)
  }
  return indexes.get(value) ?? -1
}

export function toPathOptions(
  valueCells: SingleValueType,
  options: DefaultOptionType[],
  fieldNames: InternalFieldNames,
  stringMode = false,
  optionIndexes?: OptionIndexes,
) {
  let currentList = options
  const valueOptions: {
    value: SingleValueType[number]
    index: number
    option: DefaultOptionType
  }[] = []

  for (let i = 0; i < valueCells.length; i += 1) {
    const valueCell = valueCells[i]
    const foundIndex = optionIndexes && currentList
      ? getOptionIndex(currentList, valueCell, fieldNames.value, optionIndexes)
      : currentList?.findIndex((option) => {
          const val = option[fieldNames.value]
          return stringMode ? String(val) === String(valueCell) : val === valueCell
        })
    const foundOption = foundIndex !== -1 ? currentList?.[foundIndex] : null

    valueOptions.push({
      value: foundOption?.[fieldNames.value] ?? valueCell,
      index: foundIndex,
      option: foundOption as DefaultOptionType,
    })

    currentList = foundOption?.[fieldNames.children]
  }

  return valueOptions
}

/** `toPathOptions` of many values. Looks siblings up by index instead of scanning them per value. */
export function toPathOptionsList(
  values: SingleValueType[],
  options: DefaultOptionType[],
  fieldNames: InternalFieldNames,
) {
  const optionIndexes: OptionIndexes | undefined = values.length > 1 ? new Map() : undefined
  return values.map(valueCells => toPathOptions(valueCells, options, fieldNames, false, optionIndexes))
}
