import type { ComputedRef } from 'vue'
import type { GenerateConfig } from '../generate'
import { computed } from 'vue'
import { isSameTimestamp } from '../utils/dateUtil'

/** Also in the same time zone, unlike `isSameTimestamp` */
function isSameMoment<DateType>(generateConfig: GenerateConfig<DateType>, date1: DateType, date2: DateType) {
  return isSameTimestamp(generateConfig, date1, date2)
    && !generateConfig.isAfter(date1, date2)
    && !generateConfig.isAfter(date2, date1)
}

/**
 * A computed date that stays the same object while `isSame` says so. Vapor creates the custom
 * content of a cell again whenever the date that it was given is another one.
 */
export default function useStableDate<DateType>(
  props: { generateConfig?: GenerateConfig<DateType> },
  getDate: (generateConfig: GenerateConfig<DateType>) => DateType,
  isSame: (generateConfig: GenerateConfig<DateType>, date1: DateType, date2: DateType) => boolean = isSameMoment,
): ComputedRef<DateType> {
  let lastConfig: GenerateConfig<DateType> | undefined
  let lastDate: DateType

  return computed(() => {
    const generateConfig = props.generateConfig!
    const nextDate = getDate(generateConfig)
    // The date of another library cannot be compared
    if (lastConfig !== generateConfig || !isSame(generateConfig, lastDate, nextDate)) {
      lastConfig = generateConfig
      lastDate = nextDate
    }
    return lastDate
  })
}
