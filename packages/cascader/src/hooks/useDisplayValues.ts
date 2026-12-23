import type { ComputedRef, Ref } from 'vue'
import type {
  CascaderProps,
  DefaultOptionType,
  InternalFieldNames,
  SingleValueType,
} from '../interface'
import { computed } from 'vue'
import { toPathKey } from '../utils/commonUtil'
import { joinLabels, reuseItems } from '../utils/labelUtil'
import { toPathOptionsList } from '../utils/treeUtil'
import useRenderLabel from './useRenderLabel'

export default (
  rawValues: Ref<SingleValueType[]>,
  options: Ref<DefaultOptionType[]>,
  fieldNames: Ref<InternalFieldNames>,
  multiple: Ref<boolean>,
  displayRender: Ref<CascaderProps['displayRender'] | undefined>,
): ComputedRef<any[]> => {
  const renderLabel = useRenderLabel()

  return computed<any[]>((prevItems) => {
    if (!rawValues.value.length) {
      return []
    }

    const valueOptionsList = toPathOptionsList(rawValues.value, options.value, fieldNames.value)
    const reuseItem = reuseItems(prevItems)

    return rawValues.value.map((valueCells, index) => {
      const valueOptions = valueOptionsList[index]

      const pathOptions = valueOptions.map(({ option }) => option)
      const labels = valueOptions.map(({ option, value }) => option?.[fieldNames.value.label] ?? value)
      const mergedDisplayRender = displayRender.value
      const label = mergedDisplayRender
        // Copies, as Vapor may call it more than once and it may change them
        ? renderLabel(() => mergedDisplayRender([...labels], [...pathOptions]))
        : joinLabels(multiple.value ? labels.slice(-1) : labels)

      const value = toPathKey(valueCells)

      return reuseItem({
        label,
        value,
        key: value,
        valueCells,
        disabled: pathOptions[pathOptions.length - 1]?.disabled,
      }, [multiple.value, mergedDisplayRender, ...valueCells, ...labels, ...pathOptions])
    })
  })
}
