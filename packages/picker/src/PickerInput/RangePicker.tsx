import type { VueNode } from '@v-c/util/dist/type'
import type { ComputedRef, Ref, SetupContext } from 'vue'
import type { BaseInfo, InternalMode, OpenConfig, PanelMode, RangeTimeProps, SelectorProps, SharedPickerProps, ValueDate } from '../interface'
import type { RangeValueChangeSource } from './hooks/useRangeValueChange'
import type { PopupShowTimeConfig } from './Popup'
import type { SelectorIdType } from './Selector/RangeSelector'
import { clsx } from '@v-c/util'
import omit from '@v-c/util/dist/omit'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import warning from '@v-c/util/dist/warning'
import { computed, defineComponent, nextTick, ref, shallowRef, toRef, watch } from 'vue'
import useSemantic from '../hooks/useSemantic'
import PickerTrigger from '../PickerTrigger'
import { pickTriggerProps } from '../PickerTrigger/util'
import { isSameTimestamp } from '../utils/dateUtil'
import { fillIndex, getFromDate, toArray } from '../utils/miscUtil'
import { formatValues as formatValuesByValueFormat } from '../utils/valueUtil'
import { providePickerContext } from './context'
import useCellRender from './hooks/useCellRender'
import useFieldsInvalidate from './hooks/useFieldsInvalidate'
import useFilledProps from './hooks/useFilledProps'
import useFocusEvents, { isTargetInContainers } from './hooks/useFocusEvents'
import useFocusLock from './hooks/useFocusLock'
import useOpen from './hooks/useOpen'
import usePresets from './hooks/usePresets'
import useRangeDisabledDate from './hooks/useRangeDisabledDate'
import useRangePickerValue from './hooks/useRangePickerValue'
import useRangeValue, { useInnerValue } from './hooks/useRangeValue'
import useRangeValueChange from './hooks/useRangeValueChange'
import useShowNow from './hooks/useShowNow'
import Popup from './Popup'
import RangeSelector from './Selector/RangeSelector'

export interface BaseRangePickerProps<DateType extends object>
  extends Omit<SharedPickerProps<DateType>, 'showTime' | 'id'> {
  // Structure
  id?: SelectorIdType

  separator?: VueNode

  // Value
  value?: RangeValueType<DateType | string> | null
  defaultValue?: RangeValueType<DateType | string>
  onChange?: (
    dates: NoUndefinedRangeValueType<DateType | string> | null,
    dateStrings: [string, string],
  ) => void
  onCalendarChange?: (
    dates: NoUndefinedRangeValueType<DateType | string>,
    dateStrings: [string, string],
    info: BaseInfo,
  ) => void
  onOk?: (values: NoUndefinedRangeValueType<DateType | string>) => void

  // Placeholder
  placeholder?: [string, string]

  // Picker Value
  /**
   * Config the popup panel date.
   * Every time active the input to open popup will reset with `defaultPickerValue`.
   *
   * Note: `defaultPickerValue` priority is higher than `value` for the first open.
   */
  defaultPickerValue?: [DateType | string, DateType | string] | DateType | string | null
  /**
   * Config each start & end field popup panel date.
   * When config `pickerValue`, you must also provide `onPickerValueChange` to handle changes.
   */
  pickerValue?: [DateType | string, DateType | string] | DateType | string | null
  /**
   * Each popup panel `pickerValue` includes `mode` change will trigger the callback.
   * @param date The changed picker value
   * @param info.source `panel` from the panel click. `reset` from popup open or field typing
   * @param info.mode Next `mode` panel
   */
  onPickerValueChange?: (
    date: [DateType, DateType],
    info: BaseInfo & {
      source: 'reset' | 'panel'
      mode: [PanelMode, PanelMode]
    },
  ) => void

  // Preset
  presets?: ValueDate<Exclude<RangeValueType<DateType>, null>>[]
  /** @deprecated Please use `presets` instead */
  ranges?: Record<
    string,
    Exclude<RangeValueType<DateType>, null> | (() => Exclude<RangeValueType<DateType>, null>)
  >

  // Control
  disabled?: boolean | [boolean, boolean]
  allowEmpty?: boolean | [boolean, boolean]

  // Time
  showTime?: boolean | RangeTimeProps<DateType>

  // Mode
  mode?: [startMode: PanelMode, endMode: PanelMode]
  /** Trigger on each `mode` or `pickerValue` changed. */
  onPanelChange?: (
    values: NoUndefinedRangeValueType<DateType>,
    modes: [startMode: PanelMode, endMode: PanelMode],
  ) => void
}

export interface RangePickerProps<DateType extends object = any>
  extends BaseRangePickerProps<DateType>,
  Omit<RangeTimeProps<DateType>, 'format' | 'defaultValue' | 'defaultOpenValue'> {}

function separateConfig<T>(config: T | [T, T] | null | undefined, defaultConfig: T): [T, T] {
  const singleConfig = config ?? defaultConfig

  if (Array.isArray(singleConfig)) {
    return singleConfig as [T, T]
  }

  return [singleConfig, singleConfig]
}

export type RangeValueType<DateType> = [
  start: DateType | null | undefined,
  end: DateType | null | undefined,
]

export type NoUndefinedRangeValueType<DateType> = [start: DateType | null, end: DateType | null]

function getActiveRange(activeIndex: number) {
  return activeIndex === 1 ? 'end' : 'start'
}

const RangePicker = defineComponent(
  (
    props: RangePickerProps,
    { expose }: SetupContext,
  ) => {
    // ========================= Prop =========================
    const [filledProps, internalPicker, complexPicker, formatList, maskFormat, isInvalidateDate]
      = useFilledProps<
        RangePickerProps,
        any,
        { disabled: [boolean, boolean], allowEmpty: [boolean, boolean] }
      >(toRef(() => props) as any, () => {
        const { disabled, allowEmpty } = props

        const mergedDisabled = separateConfig(disabled, false)
        const mergedAllowEmpty = separateConfig(allowEmpty, false)

        return {
          disabled: mergedDisabled,
          allowEmpty: mergedAllowEmpty,
        }
      })

    // `filledProps` is already a computed; alias it instead of wrapping it again.
    const fp = filledProps
    const prefixCls = toRef(() => fp.value.prefixCls)
    const rootClassName = toRef(() => fp.value.rootClassName)
    const styles = toRef(() => fp.value.styles)
    const classNames = toRef(() => fp.value.classNames)
    const previewValue = toRef(() => fp.value.previewValue)
    const defaultValue = toRef(() => fp.value.defaultValue)
    const value = toRef(() => fp.value.value)
    const needConfirm = toRef(() => fp.value.needConfirm)
    const onKeyDown = toRef(() => fp.value.onKeyDown)
    const disabled = toRef(() => fp.value.disabled)
    const allowEmpty = toRef(() => fp.value.allowEmpty)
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
    const defaultPickerValue = toRef(() => fp.value.defaultPickerValue)
    const pickerValue = toRef(() => fp.value.pickerValue)
    const onPickerValueChange = toRef(() => fp.value.onPickerValueChange)
    const inputReadOnly = toRef(() => fp.value.inputReadOnly)
    const suffix = toRef(() => fp.value.suffix)
    const onFocus = toRef(() => fp.value.onFocus)
    const onBlur = toRef(() => fp.value.onBlur)
    const presets = toRef(() => fp.value.presets)
    const ranges = toRef(() => props.ranges)
    const components = toRef(() => fp.value.components)
    const cellRender = toRef(() => fp.value.cellRender)
    const dateRender = toRef(() => fp.value.dateRender)
    const monthCellRender = toRef(() => fp.value.monthCellRender)
    const onClick = toRef(() => fp.value.onClick)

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

    // ======================= Semantic =======================
    const semantic = useSemantic(classNames, styles)

    // ========================= Open =========================
    const [mergedOpen, setMergeOpen] = useOpen(
      open,
      defaultOpen,
      disabled,
      (open) => {
        onOpenChange.value?.(open)
      },
    )

    const triggerOpen = (nextOpen: boolean, config?: OpenConfig) => {
      // No need to open if all disabled
      if (disabled.value.some(fieldDisabled => !fieldDisabled) || !nextOpen) {
        setMergeOpen(nextOpen, config)
      }
    }

    // ======================== Values ========================
    const onInternalCalendarChange = (dates: any[], dateStrings: string[], info: BaseInfo) => {
      if (onCalendarChange.value) {
        onCalendarChange.value(formatValuesByValueFormat(dates, {
          generateConfig: generateConfig.value,
          locale: locale.value,
          valueFormat: valueFormat.value,
        }) as any, dateStrings as any, info)
      }
    }

    const onInternalOk = (dates: any[]) => {
      onOk.value?.(formatValuesByValueFormat(dates, {
        generateConfig: generateConfig.value,
        locale: locale.value,
        valueFormat: valueFormat.value,
      }) as any)
    }

    const [mergedValue, setInnerValue, getCalendarValue, triggerCalendarChange, triggerOk]
      = useInnerValue(
        generateConfig,
        locale,
        formatList,
        ref(true), // rangeValue
        ref(false), // order
        defaultValue,
        value,
        onInternalCalendarChange,
        onInternalOk,
      )

    const calendarValue = toRef(() => getCalendarValue.value) as Ref<RangeValueType<any>>

    // ======================== Focus =========================
    const popupRef = ref<HTMLDivElement>()

    const isInternalPickerElement = (element: EventTarget | null) =>
      isTargetInContainers(element, [selectorRef.value?.nativeElement, popupRef.value])

    const [focused, onFieldFocus, onFieldBlur, onClearBlur] = useFocusEvents(
      isInternalPickerElement,
      (index, event) => {
        onFocus.value?.(event, {
          range: getActiveRange(index),
        })
      },
      (index, event) => {
        onBlur.value?.(event, {
          range: getActiveRange(index),
        })
      },
      () => {
        triggerOpen(false)
      },
    )

    // ======================== Value =========================
    const [
      /** Trigger `onChange` by check `disabledDate` */
      flushSubmit,
      /** Trigger `onChange` directly without check `disabledDate` */
      triggerSubmitChange,
      /** Reset uncommitted values */
      resetValue,
    ] = useRangeValue<RangeValueType<any>, any>(
      computed(() => ({
        ...fp.value,
        onChange: (dates: any, dateStrings: any) => {
          fp.value.onChange?.(
            formatValuesByValueFormat(dates, {
              generateConfig: generateConfig.value,
              locale: locale.value,
              valueFormat: valueFormat.value,
            }) as any,
            dateStrings,
          )
        },
      })) as any,
      mergedValue as ComputedRef<any>,
      setInnerValue,
      () => getCalendarValue.value as any,
      triggerCalendarChange,
      disabled,
      formatList,
      isInvalidateDate,
    )

    const triggerFieldCalendarChange = (index: number, date: any) => {
      triggerCalendarChange(fillIndex(getCalendarValue.value as any, index, date) as any)
    }

    const flushFieldSubmit = (index: number, needTriggerChange: boolean) => {
      const passed = flushSubmit(index, needTriggerChange)

      if (needTriggerChange) {
        triggerOpen(false, { force: true })
      }

      return passed
    }

    const enabledFieldCount = toRef(
      () => disabled.value.filter(fieldDisabled => !fieldDisabled).length,
    )

    const [
      rangeValueIndex,
      activeIndex,
      forceFocus,
      triggeredFields,
      triggerRangeValueChange,
      resetRangeValueChange,
    ] = useRangeValueChange<any>(
      enabledFieldCount,
      needConfirm as any,
      allowEmpty as any,
      () => getCalendarValue.value as any,
      triggerFieldCalendarChange,
      flushFieldSubmit,
      resetValue,
    )

    useFocusLock(rangeValueIndex, forceFocus, selectorRef as any, popupRef, triggerOpen)

    // Finalize the current interaction only after the popup is actually closed.
    // 仅在 popup 实际关闭后，统一收口当前交互。
    watch(mergedOpen, (open) => {
      if (!open) {
        triggerRangeValueChange(rangeValueIndex.value ?? activeIndex.value, 'popupClose')
      }
    })

    // ======================= ShowTime =======================
    /** Used for Popup panel */
    const mergedShowTime = computed<
      PopupShowTimeConfig<any> & Pick<RangeTimeProps<any>, 'defaultOpenValue'>
    >(() => {
      if (!showTime.value) {
        return null as any
      }

      const { disabledTime } = showTime.value as any

      const proxyDisabledTime = disabledTime
        ? (date: any) => {
            const range = getActiveRange(activeIndex.value)
            const fromDate = getFromDate(calendarValue.value, triggeredFields.value, activeIndex.value)
            return disabledTime(date, range, {
              from: fromDate,
            })
          }
        : undefined

      return { ...showTime.value, disabledTime: proxyDisabledTime }
    })

    // ========================= Mode =========================
    const internalModes = ref<[PanelMode, PanelMode]>([picker.value, picker.value] as any)
    const modes = toRef(() => (mode.value ? mode.value : internalModes.value) as [PanelMode, PanelMode])
    const setModes = (val: [PanelMode, PanelMode]) => {
      if (mode.value === undefined) {
        internalModes.value = val
      }
    }

    const mergedMode = toRef(() => modes.value[activeIndex.value] || picker.value)

    /** Extends from `mergedMode` to patch `datetime` mode */
    const internalMode = toRef((): InternalMode =>
      mergedMode.value === 'date' && mergedShowTime.value ? 'datetime' : mergedMode.value as any,
    )

    // ====================== PanelCount ======================
    const multiplePanel = toRef(() => internalMode.value === picker.value && internalMode.value !== 'time')

    // ======================= Show Now =======================
    const mergedShowNow = useShowNow(picker as any, mergedMode as any, showNow, showToday, ref(true))

    // ===================== DisabledDate =====================
    const mergedDisabledDate = useRangeDisabledDate(
      calendarValue as any,
      disabled,
      activeIndex,
      triggeredFields,
      generateConfig,
      locale,
      disabledDate,
    )

    // ======================= Validate =======================
    const [submitInvalidates, onSelectorInvalid] = useFieldsInvalidate(
      calendarValue,
      isInvalidateDate,
      allowEmpty,
    )

    // ===================== Picker Value =====================
    const [currentPickerValue, setCurrentPickerValue] = useRangePickerValue(
      generateConfig,
      locale,
      calendarValue,
      modes as any,
      mergedOpen,
      focused,
      activeIndex,
      internalPicker,
      multiplePanel,
      defaultPickerValue,
      pickerValue,
      toRef(() => mergedShowTime.value?.defaultOpenValue as any),
      onPickerValueChange,
      minDate,
      maxDate,
    )

    // >>> Mode need wait for `pickerValue`
    const triggerModeChange = (nextPickerValue: any, nextMode: PanelMode, triggerEvent?: boolean) => {
      const clone = fillIndex(
        modes.value,
        activeIndex.value,
        nextMode,
      ) as [PanelMode, PanelMode]

      if (clone[0] !== modes.value[0] || clone[1] !== modes.value[1]) {
        setModes(clone)
      }

      // Compatible with `onPanelChange`
      if (onPanelChange.value && triggerEvent !== false) {
        const clonePickerValue = [...calendarValue.value] as RangeValueType<any>
        if (nextPickerValue) {
          clonePickerValue[activeIndex.value] = nextPickerValue
        }
        onPanelChange.value(clonePickerValue as any, clone)
      }
    }

    // ======================== Change ========================
    const fillCalendarValue = (date: any, index: number) =>
      // Trigger change only when date changed
      fillIndex(calendarValue.value, index, date) as RangeValueType<any>

    // ======================== Submit ========================
    /**
     * Trigger by confirm operation.
     * This function has already handle the `needConfirm` check logic.
     * - Selector: enter key
     * - Panel: OK button
     */
    const triggerPartConfirm = (date?: any, source: RangeValueChangeSource = 'confirm') => {
      triggerRangeValueChange(activeIndex.value, source, date ?? undefined)
    }

    // ======================== Click =========================
    const onSelectorClick = (event: MouseEvent) => {
      const rootNode = (event.target as HTMLElement).getRootNode()
      if (
        !selectorRef.value?.nativeElement?.contains(
          ((rootNode as Document | ShadowRoot).activeElement ?? document.activeElement) as Node,
        )
      ) {
        // Click to focus the enabled input
        const enabledIndex = disabled.value.findIndex(d => !d)
        if (enabledIndex >= 0) {
          selectorRef.value?.focus({ index: enabledIndex } as any)
        }
      }

      // Delay to trigger `onPopupClose` after `triggerOpen`
      nextTick(() => {
        triggerOpen(true)

        onClick.value?.(event as any)
      })
    }

    const onSelectorClear = () => {
      resetRangeValueChange()
      triggerSubmitChange(null as any)
      triggerOpen(false, { force: true })
      fp.value.onClear?.()
    }

    // Escape discards the typed value here as well, like in the inputs.
    // 与在输入框中一致，在清除按钮上按 Escape 同样放弃已输入的值。
    const onClearKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        triggerRangeValueChange(activeIndex.value, 'esc')
        triggerOpen(false)
      }
    }

    // ======================== Hover =========================
    const hoverSource = ref<'cell' | 'preset' | null>(null)
    const internalHoverValues = ref<RangeValueType<any> | null>(null)

    const hoverValues = computed(() => {
      return internalHoverValues.value || calendarValue.value
    })

    // "Weak" hover only highlights the hovered cell instead of composing a range.
    // Use it while choosing the first value so the pending selection remains selected.
    const showWeakHover = computed(() =>
      // Preset hover always previews the whole range.
      hoverSource.value === 'cell'
      // Once the other field has a value, range hover takes precedence.
      && !calendarValue.value[(activeIndex.value + 1) % 2]
      // Only a changed active value needs weak hover.
      && !isSameTimestamp(
        generateConfig.value,
        calendarValue.value[activeIndex.value],
        mergedValue.value?.[activeIndex.value],
      ),
    )
    const activeHoverValue = toRef(() => internalHoverValues.value?.[activeIndex.value])

    // Clean up `internalHoverValues` when closed
    watch(mergedOpen, () => {
      if (!mergedOpen.value) {
        internalHoverValues.value = null
      }
    })

    // ========================================================
    // ==                       Panels                       ==
    // ========================================================
    // Save the offset with active bar position
    // const [activeOffset, setActiveOffset] = React.useState(0);
    const activeInfo = ref<
      [activeInputLeft: number, activeInputRight: number, selectorWidth: number]
    >([0, 0, 0])

    const onSetHover = (date: RangeValueType<any> | null, source: 'cell' | 'preset') => {
      if (previewValue.value !== 'hover') {
        return
      }
      internalHoverValues.value = date
      hoverSource.value = source
    }

    // ======================= Presets ========================
    const presetList = usePresets(presets, ranges)

    const onPresetHover = (nextValues: RangeValueType<any> | null) => {
      onSetHover(nextValues, 'preset')
    }

    const onPresetSubmit = (nextValues: RangeValueType<any>) => {
      const passed = triggerSubmitChange(nextValues)

      if (passed) {
        // The preset ends the interaction. Closing the popup must not submit again.
        // 预设会结束本轮交互，随后关闭 popup 时不应再次提交。
        resetRangeValueChange()
        triggerOpen(false, { force: true })
      }
    }

    const onNow = (now: any) => {
      triggerPartConfirm(now)
    }

    // ======================== Panel =========================
    const onPanelHover = (date: any) => {
      onSetHover(date ? fillCalendarValue(date, activeIndex.value) : null, 'cell')
    }

    // >>> Focus
    const onPanelFocus = (event: FocusEvent) => {
      triggerOpen(true)
      onFieldFocus(activeIndex.value, 'panel', event)
    }

    // ========================================================
    // ==                      Selector                      ==
    // ========================================================

    // ======================== Change ========================
    const onSelectorChange = (date: any, index: number) => {
      triggerRangeValueChange(index, 'input', date)
    }

    const onSelectorInputChange = () => {
      triggerRangeValueChange(activeIndex.value, 'input')
    }

    const onSelectorBlur: SelectorProps['onBlur'] = (event, index) => {
      onFieldBlur(index!, 'input', event)
    }

    const onSelectorKeyDown: SelectorProps['onKeyDown'] = (event, preventDefault) => {
      if (event.key === 'Tab') {
        triggerPartConfirm(null, 'keyboard-submit-weak')
      }
      else if (event.key === 'Escape') {
        triggerRangeValueChange(activeIndex.value, 'esc')
        triggerOpen(false)
      }

      onKeyDown.value?.(event, preventDefault)
    }

    // >>> Calendar
    const onPanelSelect = (date: any) => {
      const panelFinished
        = !complexPicker.value && internalPicker.value === internalMode.value

      triggerRangeValueChange(
        activeIndex.value,
        panelFinished ? 'panel-final' : 'panel-intermediate',
        date,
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
      toRef(() => getActiveRange(activeIndex.value)),
    )

    // >>> Value
    const panelValue = toRef(() => calendarValue.value[activeIndex.value] || null)

    // >>> invalid
    const isPopupInvalidateDate = (date: any) => {
      return isInvalidateDate(date, {
        activeIndex: activeIndex.value,
      })
    }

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
        'disabledTime',
        'classNames',
        'styles',
      ])
      return restProps
    })

    // ======================= Context ========================
    const context = computed(() => {
      const [mergedClassNames, mergedStyles] = semantic.value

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
    watch([mergedOpen, activeIndex, picker], () => {
      if (mergedOpen.value && activeIndex.value !== undefined) {
        // Legacy compatible. This effect update should not trigger `onPanelChange`
        triggerModeChange(null, picker.value as any, false)
      }
    }, { flush: 'post' })

    // ======================= Selector =======================
    const onSelectorFocus: SelectorProps['onFocus'] = (event, index) => {
      triggerRangeValueChange(index!, 'field-switch')

      triggerOpen(true, {
        inherit: true,
      })

      onFieldFocus(index!, 'input', event)
    }
    // ====================== DevWarning ======================
    if (process.env.NODE_ENV !== 'production') {
      const isIndexEmpty = (index: number) => {
        return (
          // Value is empty
          !value.value?.[index]
          // DefaultValue is empty
          && !defaultValue.value?.[index]
        )
      }

      if (
        disabled.value.some(
          (fieldDisabled, index) => fieldDisabled && isIndexEmpty(index) && !allowEmpty.value[index],
        )
      ) {
        warning(
          false,
          '`disabled` should not set with empty `value`. You should set `allowEmpty` or `value` instead.',
        )
      }
    }

    // Cached, because the trigger popup renders several times while it opens
    const popupProps = computed(() => {
      const [mergedClassNames, mergedStyles] = semantic.value
      // The slots can read state that is not reactive: call them again on every opening
      void mergedOpen.value
      return {
        ...panelProps.value,
        popupContainerRef: popupRef,
        showNow: mergedShowNow.value,
        showTime: mergedShowTime.value,
        range: true,
        multiplePanel: multiplePanel.value,
        activeInfo: activeInfo.value,
        disabledDate: mergedDisabledDate,
        onFocus: onPanelFocus,
        onBlur: (event: FocusEvent) => onFieldBlur(activeIndex.value, 'panel', event),
        picker: picker.value as any,
        mode: mergedMode.value,
        internalMode: internalMode.value,
        onPanelChange: triggerModeChange,
        format: maskFormat.value,
        value: panelValue.value,
        isInvalid: isPopupInvalidateDate,
        onChange: null as any,
        onSelect: onPanelSelect,
        pickerValue: currentPickerValue.value,
        defaultOpenValue: toArray(showTime.value?.defaultOpenValue)[activeIndex.value],
        onPickerValueChange: setCurrentPickerValue,
        hoverValue: showWeakHover.value && activeHoverValue.value ? [activeHoverValue.value] : null,
        hoverRangeValue: showWeakHover.value ? null : hoverValues.value,
        onHover: onPanelHover,
        needConfirm: needConfirm.value!,
        onSubmit: (date?: any) => triggerPartConfirm(date, 'confirm'),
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
        // MISC
        {...popupProps.value as any}
      />
    )

    return () => {
      const [mergedClassNames, mergedStyles] = semantic.value

      const rangePickerProps = {
        ...fp.value,
        // Style
        class: clsx(fp.value.className, rootClassName.value, mergedClassNames?.root),
        style: { ...mergedStyles?.root, ...fp.value.style },
        // Icon
        suffix: suffix.value,
        // Active
        activeIndex: focused.value || mergedOpen.value ? activeIndex.value : null,
        activeHelp: !!internalHoverValues.value,
        allHelp: !!internalHoverValues.value && hoverSource.value === 'preset',
        focused: focused.value,
        onFocus: onSelectorFocus,
        onBlur: onSelectorBlur,
        onKeyDown: onSelectorKeyDown,
        onSubmit: () => triggerPartConfirm(null, 'keyboard-submit'),
        value: hoverValues.value,
        maskFormat: maskFormat.value,
        onChange: onSelectorChange,
        onInputChange: onSelectorInputChange,
        format: formatList.value,
        inputReadOnly: inputReadOnly.value,
        // Disabled
        disabled: disabled.value,
        // open
        open: mergedOpen.value,
        onOpenChange: triggerOpen,
        // Click
        onClick: onSelectorClick,
        onClear: onSelectorClear,
        onClearBlur: (event: FocusEvent) => onClearBlur(activeIndex.value, event),
        onClearKeyDown,
        // Invalid
        invalid: submitInvalidates.value,
        onInvalid: onSelectorInvalid,
        // Offset
        onActiveInfo: (info: [number, number, number]) => {
          activeInfo.value = info
        },
      }

      return (
        <PickerTrigger
          {...pickTriggerProps(fp.value as any)}
          popupElement={renderPanel}
          popupStyle={mergedStyles?.popup?.root}
          popupClassName={clsx(rootClassName.value, mergedClassNames?.popup?.root)}
          // Visible
          visible={mergedOpen.value}
          onClose={onPopupClose}
          // Range
          range
        >
          <RangeSelector
            // Shared
            {...rangePickerProps as any}
            // Ref
            ref={selectorRef} // handled by expose
          />
        </PickerTrigger>
      )
    }
  },
  {
    name: 'RangePicker',
    inheritAttrs: false,
  },
)

export default RangePicker
