import type { AllowClearConfig } from '@v-c/util'
import type { ComputedRef, Ref } from 'vue'
import type { Components, FormatType, InternalMode, SharedTimeProps } from '../../interface'
import type { PickerProps, RangePickerProps } from '../interface'
import { isVueRenderable, useAllowClear, warning } from '@v-c/util'
import { computed, toRef } from 'vue'
import useLocale from '../../hooks/useLocale'
import { fillShowTimeConfig, getTimeProps } from '../../hooks/useTimeConfig'
import { isSameTimestamp } from '../../utils/dateUtil'
import { toArray } from '../../utils/miscUtil'
import { parseValue } from '../../utils/valueUtil'
import { fillClearIcon } from '../Selector/hooks/useClearIcon'
import useDisabledBoundary from './useDisabledBoundary'
import { useFieldFormat } from './useFieldFormat'
import useInputReadOnly from './useInputReadOnly'
import useInvalidate from './useInvalidate'

type PickedProps<DateType extends object = any>
  = | RangePickerProps<DateType>
    | PickerProps<DateType>

type GetGeneric<T> = T extends PickedProps<infer U> ? U : never

// Stable fallbacks so getter refs do not hand out a fresh `{}` on every read.
const EMPTY_STYLES = {}
const EMPTY_CLASS_NAMES = {}

function useList<T, M = T>(
  value: Ref<T | T[] | undefined>,
  fillMode = false,
  transform?: (item: T) => M,
  isSameItem?: (prev: M, next: M) => boolean,
) {
  // React `useList` memoizes on the raw `value` prop only, so an unrelated
  // re-render never produces a new array. The Vue computed also tracks the
  // transform deps (locale/generateConfig), so keep the previous array when
  // items are equivalent to avoid downstream watchers resetting draft state.
  let cache: M[] | undefined
  return computed(() => {
    const val = value.value
    let list
      = val === null || val === undefined
        ? val
        : toArray(val).map(item => (transform ? transform(item) : item))

    if (fillMode && list && Array.isArray(list)) {
      const clone = [...list]
      clone[1] = clone[1] || clone[0]
      list = clone
    }

    if (isSameItem && cache && Array.isArray(list)
      && cache.length === list.length
      && list.every((item, index) => item === cache![index] || isSameItem(cache![index], item as M))
    ) {
      return cache
    }

    cache = Array.isArray(list) ? (list as M[]) : undefined
    return list
  })
}

/**
 * Align the outer props with unique typed and fill undefined props.
 * This is shared with both RangePicker and Picker. This will do:
 * - Convert `value` & `defaultValue` to array
 * - handle the legacy props fill like `clearIcon` + `allowClear` = `clearIcon`
 *
 * Only props that are filled are here, read the others from `props`. Each of them is a ref of
 * its own, so a change of one does not touch what depends on the others. Plain field reads are
 * `toRef(getter)` (no computed bookkeeping); only values that build new objects or run side
 * effects are computeds.
 */
export default function useFilledProps<
  InProps extends PickedProps,
  DateType extends GetGeneric<InProps>,
>(props: InProps) {
  // Default Values
  const mergedPicker = toRef(() => props.picker || 'date')
  const mergedPrefixCls = toRef(() => props.prefixCls || 'vc-picker')
  const mergedPreviewValue = toRef(() => props.previewValue ?? 'hover')
  const mergedStyles = toRef(() => props.styles || EMPTY_STYLES)
  const mergedClassNames = toRef(() => props.classNames || EMPTY_CLASS_NAMES)
  const mergedOrder = toRef(() => props.order ?? true)
  const mergedComponents = computed<Components>(() => ({
    input: props.inputRender as any,
    ...props.components,
  }))

  // ======================== Picker ========================
  /** Almost same as `picker`, but add `datetime` for `date` with `showTime` */
  const internalPicker = toRef((): InternalMode =>
    mergedPicker.value === 'date' && props.showTime
      ? 'datetime'
      : mergedPicker.value,
  )

  /** The picker is `datetime` or `time` */
  const multipleInteractivePicker = toRef(
    () =>
      internalPicker.value === 'time' || internalPicker.value === 'datetime',
  )
  const complexPicker = toRef(
    (): boolean | undefined => multipleInteractivePicker.value || (props as any).multiple,
  )

  const mergedNeedConfirm = toRef(
    () => {
      return props.needConfirm ?? multipleInteractivePicker.value
    },
  )

  // ========================== Time ==========================
  // Auto `format` need to check `showTime.showXXX` first.
  // And then merge the `locale` into `mergedShowTime`.
  const timePropsInfo = computed(() => getTimeProps(props as any))

  // [timeProps, localeTimeProps, showTimeFormat, propFormat]
  const timeProps = toRef(() => timePropsInfo.value[0])
  const localeTimeProps = toRef(() => timePropsInfo.value[1])
  const showTimeFormat = toRef(() => timePropsInfo.value[2])
  const propFormat = toRef(() => timePropsInfo.value[3])

  // ======================= Locales ========================
  const mergedLocale = useLocale(
    toRef(() => props.locale),
    localeTimeProps,
  )
  const valueFormat = toRef(() => (props as any).valueFormat)

  const parseByValueFormat = (val: any) =>
    parseValue(val, {
      generateConfig: props.generateConfig,
      locale: mergedLocale.value,
      valueFormat: valueFormat.value,
    })

  const mergedShowTime = computed(() =>
    fillShowTimeConfig(
      internalPicker.value,
      showTimeFormat.value,
      propFormat.value,
      timeProps.value,
      mergedLocale.value,
    ),
  )

  const isSameParsedDate = (prev: any, next: any) =>
    isSameTimestamp(props.generateConfig, prev, next)

  const values = useList(toRef(() => props.value), false, parseByValueFormat, isSameParsedDate)
  const defaultValues = useList(toRef(() => props.defaultValue), false, parseByValueFormat, isSameParsedDate)
  const pickerValues = useList(toRef(() => props.pickerValue), false, parseByValueFormat, isSameParsedDate)
  const defaultPickerValues = useList(
    toRef(() => props.defaultPickerValue),
    false,
    parseByValueFormat,
    isSameParsedDate,
  )

  // ======================= Warning ========================
  if (process.env.NODE_ENV !== 'production') {
    warning(
      !props.components?.button,
      `'components.button' is deprecated. Please use 'components.okButton' instead.`,
    )
  }

  // ======================== Suffix ========================
  // Kept as a computed so the deprecation warning fires once per change, not per read.
  const mergedSuffix = computed(() => {
    const { suffix, suffixIcon } = props

    if (process.env.NODE_ENV !== 'production' && isVueRenderable(suffixIcon)) {
      warning(false, '`suffixIcon` is deprecated. Please use `suffix` instead.')
    }

    return suffix ?? suffixIcon
  })

  const clearConfig = useAllowClear(() => props.allowClear ?? true)

  /** With the legacy `clearIcon` */
  const mergedClearConfig = computed<AllowClearConfig>(() => ({
    ...clearConfig.value,
    clearIcon: fillClearIcon(clearConfig.value, props.clearIcon) as AllowClearConfig['clearIcon'],
  }))

  // ======================== Format ========================
  const [formatList, maskFormat] = useFieldFormat<DateType>(
    internalPicker,
    mergedLocale,
    toRef(() => props.format),
  )

  // ======================= ReadOnly =======================
  const mergedInputReadOnly = useInputReadOnly(
    formatList,
    toRef(() => props.inputReadOnly),
    toRef(() => (props as any).multiple),
  )

  // ======================= Boundary =======================
  const disabledBoundaryDate = useDisabledBoundary(
    toRef(() => props.generateConfig),
    toRef(() => props.locale),
    toRef(() => props.disabledDate),
    toRef(() => props.minDate),
    toRef(() => props.maxDate),
  )

  // ====================== Invalidate ======================
  const isInvalidateDate = useInvalidate(
    toRef(() => props.generateConfig),
    mergedPicker,
    // useInvalidate reads the disabled date through `ref.value`.
    // useDisabledBoundary returns the merged predicate, so wrap it in a computed.
    toRef(() => disabledBoundaryDate),
    mergedShowTime,
  )

  return [
    {
      prefixCls: mergedPrefixCls,
      previewValue: mergedPreviewValue,
      locale: mergedLocale,
      picker: mergedPicker,
      styles: mergedStyles,
      classNames: mergedClassNames,
      order: mergedOrder,
      components: mergedComponents,
      suffix: mergedSuffix,
      clearConfig: mergedClearConfig,
      showTime: mergedShowTime as ComputedRef<SharedTimeProps<DateType> | null>,
      value: values as ComputedRef<DateType[] | null | undefined>,
      defaultValue: defaultValues as ComputedRef<DateType[] | null | undefined>,
      pickerValue: pickerValues as ComputedRef<DateType[] | null | undefined>,
      defaultPickerValue: defaultPickerValues as ComputedRef<DateType[] | null | undefined>,
      needConfirm: mergedNeedConfirm,
      inputReadOnly: mergedInputReadOnly,
      disabledDate: disabledBoundaryDate,
    },
    internalPicker,
    complexPicker,
    formatList as ComputedRef<FormatType<DateType>[]>,
    maskFormat,
    isInvalidateDate,
  ] as const
}
