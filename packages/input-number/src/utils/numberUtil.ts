import type { DecimalClass, ValueType } from '@v-c/mini-decimal'
import getMiniDecimal, { num2str, trimNumber } from '@v-c/mini-decimal'

const WHEEL_LINE_HEIGHT = 40
const WHEEL_PAGE_HEIGHT = 800

export function getDecupleSteps(step: string | number) {
  const stepStr = typeof step === 'number' ? num2str(step) : trimNumber(step).fullStr
  const hasPoint = stepStr.includes('.')
  if (!hasPoint) {
    return `${step}0`
  }
  return trimNumber(stepStr.replace(/(\d)\.(\d)/g, '$1$2.')).fullStr
}

/** Normalize `deltaY` to pixels — browsers may report it in lines or pages. */
export function getWheelDeltaY(event: WheelEvent) {
  switch (event.deltaMode) {
    case 1:
      return event.deltaY * WHEEL_LINE_HEIGHT
    case 2:
      return event.deltaY * WHEEL_PAGE_HEIGHT
    default:
      return event.deltaY
  }
}

export function getDecimalValue(stringMode: boolean | undefined, decimalValue: DecimalClass) {
  if (stringMode || decimalValue.isEmpty()) {
    return decimalValue.toString()
  }

  return decimalValue.toNumber()
}

export function getDecimalIfValidate(value: ValueType) {
  const decimal = getMiniDecimal(value)
  return decimal.isInvalidate() ? null : decimal
}
