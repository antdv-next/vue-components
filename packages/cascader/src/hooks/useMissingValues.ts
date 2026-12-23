import type { Ref } from 'vue'
import type { DefaultOptionType, InternalFieldNames, SingleValueType } from '../interface'
import { toPathOptionsList } from '../utils/treeUtil'

export type GetMissValues = ReturnType<typeof useMissingValues>

export default function useMissingValues(
  options: Ref<DefaultOptionType[]>,
  fieldNames: Ref<InternalFieldNames>,
) {
  return (rawValues: SingleValueType[]): [SingleValueType[], SingleValueType[]] => {
    const missingValues: SingleValueType[] = []
    const existsValues: SingleValueType[] = []

    if (!rawValues.length) {
      return [existsValues, missingValues]
    }

    toPathOptionsList(rawValues, options.value, fieldNames.value).forEach((pathOptions, index) => {
      const valueCell = rawValues[index]
      if (pathOptions.every(opt => opt.option)) {
        existsValues.push(valueCell)
      }
      else {
        missingValues.push(valueCell)
      }
    })

    return [existsValues, missingValues]
  }
}
