import type { Locale } from '../../../interface'
import type { TimeUnitType, Unit } from '../../interface'

export function flattenUnits(units: Unit<string | number>[]) {
  return units.map(({ value, label, disabled }) => [value, label, disabled].join(',')).join(';')
}

export const LIST_LABEL_MAP: Record<TimeUnitType, (locale: Locale) => string | undefined> = {
  hour: locale => locale.hourSelect,
  minute: locale => locale.minuteSelect,
  second: locale => locale.secondSelect,
  millisecond: locale => locale.millisecondSelect,
  meridiem: locale => locale.meridiemSelect,
}

// `en_US` → `en-US`, `sr_Cyrl_RS` → `sr-Cyrl-RS`
const toBCP47 = (code: string) => code.replace(/_/g, '-')

// Building an `Intl.NumberFormat` is far more expensive than using it, and every
// cell of every column needs one, so keep one per locale and unit.
const unitFormatters = new Map<string, Intl.NumberFormat>()

function formatUnit(
  value: string | number,
  locale: Locale,
  unit: Exclude<TimeUnitType, 'meridiem'>,
) {
  // `toLocaleString` only accepts a locale and options for numbers
  if (typeof value !== 'number') {
    return value.toLocaleString()
  }

  const code = toBCP47(locale.locale)
  const cacheKey = `${code}|${unit}`
  let formatter = unitFormatters.get(cacheKey)
  if (!formatter) {
    formatter = new Intl.NumberFormat(code, {
      style: 'unit',
      unit,
      unitDisplay: 'long',
    })
    unitFormatters.set(cacheKey, formatter)
  }
  return formatter.format(value)
}

export const LIST_ITEM_LABEL_MAP: Record<
  TimeUnitType,
  (value: string | number, locale: Locale) => string
> = {
  hour: (value, locale) => formatUnit(value, locale, 'hour'),
  minute: (value, locale) => formatUnit(value, locale, 'minute'),
  second: (value, locale) => formatUnit(value, locale, 'second'),
  millisecond: (value, locale) => formatUnit(value, locale, 'millisecond'),
  meridiem: value => value.toString(),
}
