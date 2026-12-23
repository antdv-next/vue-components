import type { Ref } from 'vue'
import type { LabeledValueType, SafeKey } from '../interface'
import isEqual from '@v-c/util/dist/isEqual'
import { computed, shallowRef } from 'vue'

/**
 * This function will try to cache labels for values to avoid label missing when options removed.
 * A value which never had a label shows itself.
 * With `reusable`, a value whose fields did not change also keeps its object.
 */
export default function useCache(
  values: Ref<LabeledValueType[]>,
  reusable: () => boolean,
): [Ref<LabeledValueType[]>] {
  const cacheRef = shallowRef({
    valueLabels: new Map<SafeKey, any>(),
  })

  const filledValues = computed<LabeledValueType[]>((prevValues) => {
    const { valueLabels } = cacheRef.value
    const valueLabelsCache = new Map<SafeKey, any>()

    const canReuse = reusable()

    const merged = values.value.map((item, index) => {
      const { value, label } = item
      const mergedLabel = label ?? valueLabels.get(value as SafeKey) ?? value

      // Save in cache
      valueLabelsCache.set(value as SafeKey, mergedLabel)

      const filledValue = {
        ...item,
        label: mergedLabel,
      }
      const prevValue = prevValues?.[index]
      return canReuse && isEqual(prevValue, filledValue, true) ? prevValue! : filledValue
    })

    cacheRef.value.valueLabels = valueLabelsCache

    return merged
  })

  return [filledValues]
}
