import type { ComputedRef } from 'vue'
import type { Color } from '../color'
import type { ColorGenInput } from '../interface'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import { computed } from 'vue'
import { generateColor } from '../util'

type ColorValue = ColorGenInput | undefined

function useColorState(
  defaultValue: ColorValue,
  getValue: () => ColorValue,
): [ComputedRef<Color>, (value: ColorValue) => void] {
  const [mergedValue, setValue] = useControlled<ColorGenInput>(getValue, defaultValue)
  const color = computed(() => generateColor(mergedValue.value!))

  return [color, setValue]
}

export default useColorState
