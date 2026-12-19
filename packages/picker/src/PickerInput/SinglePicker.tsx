import type { SetupContext } from 'vue'
import type {
  BaseInfo,
  PanelMode,
  SelectorProps,
  SharedPickerProps,
  SharedTimeProps,
  ValueDate,
} from '../interface'
import type { RangeValueChangeSource } from './hooks/useRangeValueChange'
import { clsx } from '@v-c/util'
import omit from '@v-c/util/dist/omit'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, defineComponent, ref, shallowRef, toRef, watch } from 'vue'
import useSemantic from '../hooks/useSemantic'
import useToggleDates from '../hooks/useToggleDates'
import PickerTrigger from '../PickerTrigger'
import { pickTriggerProps } from '../PickerTrigger/util'
import { toArray } from '../utils/miscUtil'
import { formatValue as formatByValueFormat, formatValues as formatValuesByValueFormat } from '../utils/valueUtil'
import { providePickerContext } from './context'
import useCellRender from './hooks/useCellRender'
import useFieldsInvalidate from './hooks/useFieldsInvalidate'
import useFilledProps from './hooks/useFilledProps'
import useFocusEvents, { isTargetInContainers } from './hooks/useFocusEvents'
import useOpen from './hooks/useOpen'
import usePresets from './hooks/usePresets'
import useRangePickerValue from './hooks/useRangePickerValue'
import useRangeValue, { useInnerValue } from './hooks/useRangeValue'
import useRangeValueChange from './hooks/useRangeValueChange'
import useShowNow from './hooks/useShowNow'
import Popup from './Popup'
import SingleSelector from './Selector/SingleSelector'

// TODO: isInvalidateDate with showTime.disabledTime should not provide `range` prop

export interface CustomTagProps<DateType extends object = any> {
  label: any
  value: DateType
  disabled: boolean
  onClose: (event?: MouseEvent) => void
  closable: boolean
}

export interface BasePickerProps<
  DateType extends object = any,
> extends SharedPickerProps<DateType> {
  // Structure
  id?: string

  /** Not support `time` or `datetime` picker */
  multiple?: boolean
  removeIcon?: any
  /** Only work when `multiple` is in used */
  maxTagCount?: number | 'responsive'
  /** Only works when `multiple` is in use */
  tagRender?: (props: CustomTagProps<DateType>) => any

  // Value
  value?: DateType | DateType[] | string | string[] | null
  defaultValue?: DateType | DateType[] | string | string[]
  onChange?: (
    date: DateType | DateType[] | string | string[] | null,
    dateString: string | string[],
  ) => void
  onCalendarChange?: (
    date: DateType | DateType[] | string | string[],
    dateString: string | string[],
    info: BaseInfo,
  ) => void
  /**  */
  onOk?: (value?: DateType | DateType[] | string | string[]) => void

  // Placeholder
  placeholder?: string

  // Picker Value
  /**
   * Config the popup panel date.
   * Every time active the input to open popup will reset with `defaultPickerValue`.
   *
   * Note: `defaultPickerValue` priority is higher than `value` for the first open.
   */
  defaultPickerValue?: DateType | string | null
  /**
   * Config each start & end field popup panel date.
   * When config `pickerValue`, you must also provide `onPickerValueChange` to handle changes.
   */
  pickerValue?: DateType | string | null
  /**
   * Each popup panel `pickerValue` change will trigger the callback.
   * @param date The changed picker value
   * @param info.source `panel` from the panel click. `reset` from popup open or field typing.
   */
  onPickerValueChange?: (
    date: DateType,
    info: {
      source: 'reset' | 'panel'
      mode: PanelMode
    },
  ) => void

  // Preset
  presets?: ValueDate<DateType>[]

  // Control
  disabled?: boolean

  // Mode
  mode?: PanelMode
  onPanelChange?: (values: DateType, modes: PanelMode) => void
}

export interface PickerProps<DateType extends object = any> extends
  BasePickerProps<DateType>,
  Omit<SharedTimeProps<DateType>, 'format' | 'defaultValue'> {
  use12Hours?: boolean
}

function noop() {}

/** Set for the selector one by one, or only read by the panel and the trigger */
const SELECTOR_OMIT_PROPS = new Set<string>([
  'autoFocus',
  'autofocus',
  'tabIndex',
  'tabindex',
  'onClick',
  'onMouseDown',
  'onMousedown',
  // Semantic styles come from the picker context
  'classNames',
  'styles',
  'rootClassName',
  // Panel
  'cellRender',
  'components',
  'dateRender',
  'defaultOpen',
  'defaultOpenValue',
  'defaultPickerValue',
  'defaultValue',
  'disabledDate',
  'maxDate',
  'minDate',
  'mode',
  'monthCellRender',
  'needConfirm',
  'nextIcon',
  'onCalendarChange',
  'onOk',
  'onPanelChange',
  'onPickerValueChange',
  'order',
  'panelRender',
  'pickerValue',
  'presets',
  'previewValue',
  'prevIcon',
  'renderExtraFooter',
  'showNow',
  'showTime',
  'showToday',
  'showWeek',
  'superNextIcon',
  'superPrevIcon',
  'valueFormat',
  // Trigger
  'builtinPlacements',
  'getPopupContainer',
  'placement',
  'popupAlign',
  'transitionName',
])

function getSelectorProps(props: Record<string, any>) {
  const selectorProps: Record<string, any> = {}
  for (const key in props) {
    if (props[key] !== undefined && !SELECTOR_OMIT_PROPS.has(key)) {
      selectorProps[key] = props[key]
    }
  }
  return selectorProps
}

const SinglePicker = defineComponent<PickerProps>(
  (
    props,
    { expose }: SetupContext,
  ) => {
    // ========================= Prop =========================
    const [
      filledProps,
      internalPicker,
      complexPicker,
      formatList,
      maskFormat,
      isInvalidateDate,
    ] = useFilledProps<PickerProps, any, object>(
      toRef(() => props) as any,
    )

    // Destructure filledProps using toRefs to keep reactivity?
    // filledProps is a ComputedRef. We can access .value.
    // But we need individual refs for hooks.
    // We can create computed refs for each property.
    // `filledProps` is already a computed; alias it instead of wrapping it again.
    const fp = filledProps

    const prefixCls = toRef(() => fp.value.prefixCls)
    const rootClassName = toRef(() => fp.value.rootClassName)
    const styles = toRef(() => fp.value.styles)
    const classNames = toRef(() => fp.value.classNames)
    const previewValue = toRef(() => fp.value.previewValue)
    const order = toRef(() => fp.value.order)
    const defaultValue = toRef(() => fp.value.defaultValue)
    const value = toRef(() => fp.value.value)
    const needConfirm = toRef(() => fp.value.needConfirm)
    // const onChange = toRef(() => fp.value.onChange)
    const onKeyDown = toRef(() => fp.value.onKeyDown)
    const disabled = toRef(() => fp.value.disabled)
    const disabledDate = toRef(() => fp.value.disabledDate)
    const minDate = toRef(() => fp.value.minDate)
    const maxDate = toRef(() => fp.value.maxDate)
    const defaultOpen = toRef(() => fp.value.defaultOpen)
    const open = toRef(() => fp.value.open)
    const onOpenChange = toRef(() => fp.value.onOpenChange)
    const locale = toRef(() => fp.value.locale)
    const generateConfig = toRef(() => fp.value.generateConfig)
    const picker = toRef(() => fp.value.picker)
    const showNow = toRef(() => fp.value.showNow)
    const showToday = toRef(() => fp.value.showToday)
    const showTime = toRef(() => fp.value.showTime)
    const mode = toRef(() => fp.value.mode)
    const onPanelChange = toRef(() => fp.value.onPanelChange)
    const onCalendarChange = toRef(() => fp.value.onCalendarChange)
    const onOk = toRef(() => fp.value.onOk)
    const valueFormat = toRef(() => fp.value.valueFormat)
    const multiple = toRef(() => fp.value.multiple)
    const defaultPickerValue = toRef(() => fp.value.defaultPickerValue)
    const pickerValue = toRef(() => fp.value.pickerValue)
    const onPickerValueChange = toRef(() => fp.value.onPickerValueChange)
    const inputReadOnly = toRef(() => fp.value.inputReadOnly)
    const suffix = toRef(() => fp.value.suffix)
    const removeIcon = toRef(() => fp.value.removeIcon)
    const onFocus = toRef(() => fp.value.onFocus)
    const onBlur = toRef(() => fp.value.onBlur)
    const presets = toRef(() => fp.value.presets)
    const components = toRef(() => fp.value.components)
    const cellRender = toRef(() => fp.value.cellRender)
    const dateRender = toRef(() => fp.value.dateRender)
    const monthCellRender = toRef(() => fp.value.monthCellRender)
    const onClick = computed(() => {
      const handler = fp.value.onClick as any
      if (Array.isArray(handler)) {
        return (event: MouseEvent) => {
          handler.forEach((fn: any) => fn?.(event))
        }
      }
      return handler
    })
    const autoFocus = toRef(() => (fp.value as any).autoFocus ?? (fp.value as any).autofocus)
    const tabIndex = toRef(() => (fp.value as any).tabIndex ?? (fp.value as any).tabindex)
    const onMouseDown = toRef(
      () => (fp.value as any).onMouseDown ?? (fp.value as any).onMousedown ?? noop,
    )

    // ========================= Refs =========================
    const selectorRef = shallowRef()
    expose({
      nativeElement: toRef(() => selectorRef.value?.nativeElement),
      focus: (options?: FocusOptions) => {
        selectorRef.value?.focus(options)
      },
      blur: () => {
        selectorRef.value?.blur()
      },
    })

    // ========================= Util =========================
    function pickerParam<T>(values: T | T[]) {
      if (values === null) {
        return null
      }

      return multiple.value ? values : (values as T[])[0]
    }

    const toValueByFormat = (values: any[] | null) => {
      const parsed = pickerParam(values as any)
      const config = {
        generateConfig: generateConfig.value,
        locale: locale.value,
        valueFormat: valueFormat.value,
      }

      if (Array.isArray(parsed)) {
        return formatValuesByValueFormat(parsed, config)
      }

      return formatByValueFormat(parsed, config)
    }

    const toggleDates = useToggleDates(generateConfig, locale, internalPicker)

    // ======================= Semantic =======================
    const semanticCtx = useSemantic(classNames, styles)

    // ========================= Open =========================
    const [mergedOpen, triggerOpen] = useOpen(
      open,
      defaultOpen,
      computed(() => [disabled.value]),
      (open) => {
        onOpenChange.value?.(open)
      },
    )

    // ======================= Calendar =======================
    const onInternalCalendarChange = (
      dates: any[],
      dateStrings: string[],
      info: BaseInfo,
    ) => {
      if (onCalendarChange.value) {
        const filteredInfo = {
          ...info,
        }
        delete filteredInfo.range
        onCalendarChange.value(
          toValueByFormat(dates),
          pickerParam(dateStrings)!,
          filteredInfo,
        )
      }
    }

    const onInternalOk = (dates: any[]) => {
      onOk.value?.(toValueByFormat(dates))
    }

    // ======================== Values ========================
    const [
      mergedValue,
      setInnerValue,
      getCalendarValue,
      triggerCalendarChange,
      triggerOk,
    ] = useInnerValue(
      generateConfig,
      locale,
      formatList,
      ref(false), // rangeValue
      order,
      defaultValue,
      value,
      onInternalCalendarChange,
      onInternalOk,
    )

    const calendarValue = toRef(() => getCalendarValue.value)

    // ======================== Focus =========================
    const popupRef = ref<HTMLDivElement>()

    const isInternalPickerElement = (element: EventTarget | null) =>
      isTargetInContainers(element, [selectorRef.value?.nativeElement, popupRef.value])

    const [focused, onFieldFocus, onFieldBlur, onClearBlur] = useFocusEvents(
      isInternalPickerElement,
      (_index, event) => {
        onFocus.value?.(event, {})
      },
      (_index, event) => {
        onBlur.value?.(event, {})
      },
      () => {
        triggerOpen(false)
      },
    )

    // ========================= Mode =========================
    const mergedMode = ref<PanelMode>(picker.value ?? mode.value)
    watch(picker, () => {
      mergedMode.value = picker.value
    })
    const setMode = (val: PanelMode) => {
      mergedMode.value = val
    }

    /** Extends from `mergedMode` to patch `datetime` mode */
    const internalMode = toRef(() =>
      mergedMode.value === 'date' && showTime.value
        ? 'datetime'
        : mergedMode.value,
    )

    // ======================= Show Now =======================
    const mergedShowNow = useShowNow(
      picker as any,
      mergedMode,
      showNow,
      showToday,
    )

    // ======================== Value =========================
    const onInternalChange = (dates: any[] | null, dateStrings: string[] | null) => {
      if (props?.onChange) {
        props?.onChange?.(toValueByFormat(dates), pickerParam(dateStrings as any)!)
      }
    }

    const rangeValueInfo = computed(() => {
      return {
        ...fp.value,
        onChange: onInternalChange,
      }
    })
    const [
      ,
      /** Trigger `onChange` directly without check `disabledDate` */
      triggerSubmitChange,
      /** Reset uncommitted values */
      resetValue,
    ] = useRangeValue(
      // @ts-expect-error: FIXME
      rangeValueInfo,
      mergedValue,
      setInnerValue,
      () => getCalendarValue.value,
      triggerCalendarChange,
      computed(() => []), // disabled
      formatList,
      isInvalidateDate,
    )

    // Treat the complete SinglePicker value list as one field value. This keeps
    // multiple dates inside field `0` instead of exposing them as extra fields.
    // 将 SinglePicker 的整组值视为一个 field value；multiple 日期仍属于
    // field `0` 内部，不会被当成额外的 field。
    const getFieldCalendarValue = () => {
      const values = getCalendarValue.value
      return [values.length ? values : null]
    }

    const triggerFieldCalendarChange = (_index: number, nextValues: any[]) => {
      triggerCalendarChange(nextValues)
    }

    const flushFieldSubmit = (_index: number, needTriggerChange: boolean) => {
      if (!needTriggerChange) {
        return true
      }

      const passed = triggerSubmitChange(getCalendarValue.value)
      triggerOpen(false, { force: true })

      return passed
    }

    const resetFieldValue = () => {
      resetValue()
    }

    const [, activeIndex, , , triggerSingleValueChange, resetSingleValueChange]
      = useRangeValueChange<any[]>(
        ref(1),
        needConfirm as any,
        ref([false]),
        getFieldCalendarValue,
        triggerFieldCalendarChange,
        flushFieldSubmit,
        resetFieldValue,
      )

    // Finalize the current interaction only after the popup is actually closed.
    // 仅在 popup 实际关闭后，统一收口当前交互。
    watch(mergedOpen, (open) => {
      if (!open) {
        triggerSingleValueChange(0, 'popupClose')
      }
    })

    // ======================= Validate =======================
    const [submitInvalidates, onSelectorInvalid] = useFieldsInvalidate(
      calendarValue,
      isInvalidateDate,
    )

    const submitInvalidate = toRef(() =>
      submitInvalidates.value.some(invalidated => invalidated),
    )

    // ===================== Picker Value =====================
    // Proxy to single pickerValue
    const onInternalPickerValueChange = (
      dates: any[],
      info: BaseInfo & {
        source: 'reset' | 'panel'
        mode: [PanelMode, PanelMode]
      },
    ) => {
      if (onPickerValueChange.value) {
        const cleanInfo = { ...info, mode: info.mode[0] }
        delete cleanInfo.range
        onPickerValueChange.value(dates[0], cleanInfo)
      }
    }

    const [currentPickerValue, setCurrentPickerValue] = useRangePickerValue(
      generateConfig,
      locale,
      calendarValue,
      computed(() => [mergedMode.value]),
      mergedOpen,
      ref(false), // preserveOnFieldChange — SinglePicker has a single field
      activeIndex,
      internalPicker,
      ref(false), // multiplePanel,
      defaultPickerValue,
      pickerValue,
      computed(() => toArray(showTime.value?.defaultOpenValue)),
      onInternalPickerValueChange,
      minDate,
      maxDate,
    )

    // >>> Mode need wait for `pickerValue`
    // useEvent in React
    const triggerModeChange = (
      nextPickerValue: any,
      nextMode: PanelMode,
      triggerEvent?: boolean,
    ) => {
      setMode(nextMode)
      // Compatible with `onPanelChange`
      if (onPanelChange.value && triggerEvent !== false) {
        const lastPickerValue
          = nextPickerValue || calendarValue.value[calendarValue.value.length - 1]
        onPanelChange.value(lastPickerValue, nextMode)
      }
    }

    // ======================== Submit ========================
    /**
     * Submit the complete value list stored in SinglePicker field `0`.
     * 提交 SinglePicker field `0` 内保存的整组值。
     */
    const triggerConfirm = (source: RangeValueChangeSource = 'confirm') => {
      triggerSingleValueChange(0, source)
      resetSingleValueChange()
    }

    // ======================== Click =========================
    const onSelectorClick = (event: MouseEvent) => {
      if (
        !disabled.value
        && !selectorRef.value?.nativeElement?.contains(document.activeElement)
      ) {
        // Click to focus the enabled input
        selectorRef.value?.focus()
      }

      triggerOpen(true)

      onClick.value?.(event as PointerEvent)
    }

    const onSelectorClear = () => {
      triggerSubmitChange(null as any)
      triggerOpen(false, { force: true })
      fp.value.onClear?.()
    }

    // ======================== Hover =========================
    const hoverSource = ref<'cell' | 'preset' | null>(null)
    const internalHoverValue = ref<any>(null)

    const hoverValues = computed(() => {
      const values = [internalHoverValue.value, ...calendarValue.value].filter(
        date => date,
      )
      return multiple.value ? values : values.slice(0, 1)
    })

    // Selector values is different with RangePicker
    // which can not use `hoverValue` directly
    const selectorValues = computed(() => {
      if (!multiple.value && internalHoverValue.value) {
        return [internalHoverValue.value]
      }
      return calendarValue.value.filter(date => date)
    })

    // Clean up `internalHoverValues` when closed
    watch(mergedOpen, () => {
      if (!mergedOpen.value) {
        internalHoverValue.value = null
      }
    })

    const onSetHover = (date: any | null, source: 'cell' | 'preset') => {
      if (previewValue.value !== 'hover') {
        return
      }

      internalHoverValue.value = date
      hoverSource.value = source
    }

    // ========================================================
    // ==                       Panels                       ==
    // ========================================================
    // ======================= Presets ========================
    const presetList = usePresets(presets)

    const onPresetHover = (nextValue: any | null) => {
      onSetHover(nextValue, 'preset')
    }

    // TODO: handle this
    const onPresetSubmit = (nextValue: any) => {
      const nextCalendarValues = multiple.value
        ? toggleDates(getCalendarValue.value, nextValue)
        : [nextValue]
      const passed = triggerSubmitChange(nextCalendarValues)

      if (passed && !multiple.value) {
        triggerOpen(false, { force: true })
      }
    }

    const onNow = (now: any) => {
      onPresetSubmit(now)
    }

    // ======================== Panel =========================
    const onPanelHover = (date: any | null) => {
      onSetHover(date, 'cell')
    }

    // >>> Focus
    const onPanelFocus = (event: FocusEvent) => {
      triggerOpen(true)
      onFieldFocus(0, 'panel', event)
    }

    // >>> Calendar
    const onPanelSelect = (date: any) => {
      // Not change values if multiple and current panel is to match with picker
      if (multiple.value && internalMode.value !== picker.value) {
        return
      }

      const nextValues = multiple.value
        ? toggleDates(getCalendarValue.value, date)
        : [date]

      const panelFinished
        = !complexPicker.value && internalPicker.value === internalMode.value

      triggerSingleValueChange(
        0,
        panelFinished ? 'panel-final' : 'panel-intermediate',
        nextValues,
      )
    }

    // >>> Close
    const onPopupClose = () => {
      // Close popup
      triggerOpen(false)
    }

    // >>> cellRender
    const onInternalCellRender = useCellRender(
      cellRender,
      dateRender,
      monthCellRender,
    )

    // >>> invalid

    const panelProps = computed(() => {
      const domProps = pickAttrs(fp.value, false)
      const restProps = omit(fp.value, [
        ...(Object.keys(domProps) as any[]),
        'onChange',
        'onCalendarChange',
        'onClear',
        'style',
        'className',
        'onPanelChange',
        'classNames',
        'styles',
      ])
      return {
        ...restProps,
        multiple: fp.value.multiple,
      }
    })

    // ========================================================
    // ==                      Selector                      ==
    // ========================================================

    // ======================== Change ========================
    const onSelectorChange = (date: any[], source: 'input' | 'remove' = 'input') => {
      triggerSingleValueChange(0, source, date)
    }

    const onSelectorInputChange = () => {
      triggerSingleValueChange(0, 'input')
    }

    // ======================= Selector =======================
    const onSelectorFocus: SelectorProps['onFocus'] = (event) => {
      triggerSingleValueChange(0, 'field-switch')

      triggerOpen(true, {
        inherit: true,
      })

      onFieldFocus(0, 'input', event)
    }

    const onSelectorBlur: SelectorProps['onBlur'] = (event) => {
      onFieldBlur(0, 'input', event)
    }

    const onSelectorKeyDown: SelectorProps['onKeyDown'] = (event, preventDefault) => {
      if (event.key === 'Tab') {
        triggerConfirm('keyboard-submit-weak')
      }
      else if (event.key === 'Escape') {
        triggerSingleValueChange(0, 'esc')
        triggerOpen(false)
      }

      onKeyDown.value?.(event, preventDefault)
    }

    // ======================= Context ========================
    const context = computed(() => {
      const [mergedClassNames, mergedStyles] = semanticCtx.value
      return {
        prefixCls: prefixCls.value,
        locale: locale.value,
        generateConfig: generateConfig.value,
        button: components.value?.button,
        nowButton: components.value?.nowButton,
        okButton: components.value?.okButton,
        input: components.value?.input,
        classNames: mergedClassNames,
        styles: mergedStyles,
      }
    })

    providePickerContext(context)

    // ======================== Effect ========================
    // >>> Mode
    // Reset for every active
    watch(
      [mergedOpen, activeIndex, picker],
      () => {
        if (mergedOpen.value && activeIndex.value !== undefined) {
          // Legacy compatible. This effect update should not trigger `onPanelChange`
          triggerModeChange(null, picker.value, false)
        }
      },
      { flush: 'post' },
    )

    const popupProps = computed(() => {
      const [mergedClassNames, mergedStyles] = semanticCtx.value

      return {
        ...panelProps.value,
        showNow: mergedShowNow.value,
        showTime: showTime.value,
        disabledDate: disabledDate.value!,
        onFocus: onPanelFocus,
        onBlur: (event: FocusEvent) => onFieldBlur(0, 'panel', event),
        picker: picker.value as any,
        mode: mergedMode.value,
        internalMode: internalMode.value,
        onPanelChange: triggerModeChange,
        format: maskFormat.value,
        value: calendarValue.value,
        isInvalid: isInvalidateDate,
        onChange: null as any,
        onSelect: onPanelSelect,
        pickerValue: currentPickerValue.value,
        defaultOpenValue: showTime.value?.defaultOpenValue,
        onPickerValueChange: setCurrentPickerValue,
        hoverValue: hoverValues.value,
        onHover: onPanelHover,
        needConfirm: needConfirm.value!,
        onSubmit: () => triggerConfirm('confirm'),
        onOk: triggerOk,
        presets: presetList.value,
        onPresetHover,
        onPresetSubmit,
        onNow,
        cellRender: onInternalCellRender,
        classNames: mergedClassNames,
        styles: mergedStyles,
      }
    })

    // Called by the trigger popup, so a picker that was never opened does not build its panel
    const renderPanel = () => (
      <Popup
        {...popupProps.value as any}
        popupContainerRef={popupRef}
      />
    )

    return () => {
      const [mergedClassNames, mergedStyles] = semanticCtx.value
      // >>> Render
      const singleSelectorProps: Record<string, any> = {
        ...getSelectorProps(fp.value),
        class: clsx(
          fp.value.className,
          rootClassName.value,
          mergedClassNames.root,
        ),
        style: { ...mergedStyles.root, ...fp.value.style },
        suffix: suffix.value,
        removeIcon: removeIcon.value,
        activeHelp: !!internalHoverValue.value,
        allHelp:
          !!internalHoverValue.value && hoverSource.value === 'preset',
        focused: focused.value,
        onFocus: onSelectorFocus,
        onBlur: onSelectorBlur,
        onKeyDown: onSelectorKeyDown,
        onSubmit: () => triggerConfirm('keyboard-submit'),
        value: selectorValues.value,
        maskFormat: maskFormat.value,
        onChange: onSelectorChange,
        onInputChange: onSelectorInputChange,
        internalPicker: internalPicker.value,
        onMouseDown: onMouseDown.value,
        // Format
        format: formatList.value,
        inputReadOnly: inputReadOnly.value,
        // Disabled
        disabled: disabled.value,
        // Open
        open: mergedOpen.value,
        onOpenChange: triggerOpen,
        // Click
        onClick: onSelectorClick,
        onClear: onSelectorClear,
        onClearBlur: (event: FocusEvent) => onClearBlur(0, event),
        // Invalid
        invalid: submitInvalidate.value,
        onInvalid: (invalid: boolean) => {
          // Only `single` mode support type date.
          // `multiple` mode can not typing.
          onSelectorInvalid(invalid, 0)
        },
      }
      if (autoFocus.value !== undefined) {
        singleSelectorProps.autoFocus = autoFocus.value
      }
      if (tabIndex.value !== undefined) {
        singleSelectorProps.tabIndex = tabIndex.value
      }
      Object.keys(singleSelectorProps).forEach((key) => {
        if (singleSelectorProps[key] === undefined) {
          delete singleSelectorProps[key]
        }
      })
      return (
        <PickerTrigger
          {...pickTriggerProps(fp.value as any)}
          popupElement={renderPanel}
          popupStyle={mergedStyles?.popup?.root}
          popupClassName={clsx(
            rootClassName.value,
            mergedClassNames?.popup?.root,
          )}
          // Visible
          visible={mergedOpen.value}
          onClose={onPopupClose}
        >
          <SingleSelector
            // Shared
            {...singleSelectorProps as any}
            // Ref
            ref={selectorRef} // Selector ref is handled via expose in usePickerRef
          />
        </PickerTrigger>
      )
    }
  },
  {
    name: 'SinglePicker',
    inheritAttrs: false,
  },
)

export default SinglePicker
