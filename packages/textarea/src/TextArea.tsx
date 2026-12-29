import type { TextAreaProps } from './interface'
import { BaseInput, resolveOnChange, useCount } from '@v-c/input'
import { clsx, useAllowClear } from '@v-c/util'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { getAttrStyleAndClass, toPropsRefs } from '@v-c/util/dist/props-util'
import { computed, defineComponent, nextTick, shallowRef, toRaw, watch } from 'vue'
import ResizableTextArea from './ResizableTextArea.tsx'

const defaults = {
  prefixCls: 'vc-textarea',
}
const TextArea = defineComponent<TextAreaProps>(
  (props = defaults, { expose, attrs }) => {
    const { count, showCount } = toPropsRefs(props, 'count', 'showCount')
    const resizableTextAreaRef = shallowRef()
    const getTextArea = () => resizableTextAreaRef.value?.textArea
    const value = shallowRef(props?.value ?? props?.defaultValue ?? '')
    // A string is the value at compositionstart (including ''). After a
    // matching update, null keeps the native draft until the next input.
    const compositionStart = shallowRef<string | null>()
    const hasDraft = () => compositionStart.value === null
      || (compositionStart.value !== undefined && !props.changeOnComposing)
    watch(
      [() => props.value, () => !!(props.disabled || props.readOnly)],
      ([next, locked], [previous]) => {
        if (next !== previous) {
          value.value = next
        }
        if (!hasDraft()) {
          return
        }
        const nextValue = String(next ?? '')
        if (locked) {
          compositionStart.value = undefined
        }
        else if (nextValue !== compositionStart.value) {
          // Echoing the DOM value does not interrupt native composition.
          compositionStart.value = nextValue === getTextArea()?.value ? null : undefined
        }
      },
    )
    const formatValue = computed(() => value.value === undefined || value.value === null ? '' : String(value.value))
    const focused = shallowRef(false)
    const valueModifiers = computed(() => (
      props.valueModifiers
      ?? (attrs as Record<string, any>).valueModifiers
    ))
    const isLazy = computed(() => !!valueModifiers.value?.lazy)
    // Track the value emitted by compositionEnd to dedup Firefox's subsequent input event
    const compositionEndValueRef = shallowRef<string | null>(null)

    const textareaResized = shallowRef<boolean>()

    // =============================== Ref ================================
    const clearConfig = useAllowClear(() => props.allowClear)
    const holderRef = shallowRef()

    const focus = () => {
      getTextArea().focus()
    }

    expose({
      resizableTextArea: resizableTextAreaRef,
      focus,
      blur: () => {
        getTextArea().blur()
      },
      nativeElement: computed(() => holderRef.value?.nativeElement || getTextArea()),
    })

    watch(
      () => props.disabled,
      () => {
        const prev = focused.value
        if (props.disabled && prev) {
          focused.value = !props?.disabled && prev
        }
      },
      { immediate: true, flush: 'post' },
    )
    // =========================== Select Range ===========================
    const selection = shallowRef<[number, number] | null>(null)
    watch(
      selection,
      () => {
        if (selection.value) {
          getTextArea().setSelectionRange(...selection.value)
        }
      },
    )

    // ============================== Count ===============================
    const countConfig = useCount(count as any, showCount)
    const mergedMax = computed(() => countConfig.value.max ?? props.maxLength)

    // Max length value
    const hasMaxLength = computed(() => Number(mergedMax.value) > 0)

    const valueLength = computed(() => countConfig.value.strategy(formatValue.value))

    const isOutOfRange = computed(() => !!mergedMax.value && valueLength.value > mergedMax.value)

    // ============================== Change ==============================
    // Chrome skips compositionend when a reset interrupts composition. The next
    // input then reports isComposing: false, so drop the leftover draft.
    const clearSkippedComposition = (e: Event) => {
      const { isComposing } = e as InputEvent
      if (compositionStart.value === null ? (props.changeOnComposing || !isComposing) : isComposing === false) {
        compositionStart.value = undefined
      }
    }

    const resolveChangeValue = (currentValue: string) => {
      let cutValue = currentValue
      if (
        compositionStart.value === undefined
        && countConfig.value.exceedFormatter
        && countConfig.value.max
        && countConfig.value.strategy(currentValue) > countConfig.value.max
      ) {
        cutValue = countConfig.value.exceedFormatter(currentValue, {
          max: countConfig.value.max,
        })

        // When we already reached max and new input is truncated to the same value,
        // `value` may not change so Vue won't re-render. Force the native textarea
        // value back to the truncated text to drop the extra characters (non-IME).
        const textarea = getTextArea()

        if (currentValue !== cutValue) {
          selection.value = [
            textarea.selectionStart || 0,
            textarea.selectionEnd || 0,
          ]
        }
      }
      return cutValue
    }

    const updateDraftValue = (currentValue: string) => {
      const cutValue = resolveChangeValue(currentValue)
      const textarea = getTextArea()
      if (textarea && textarea.value !== cutValue) {
        textarea.value = cutValue
      }
      value.value = cutValue
    }

    const syncControlledValue = () => {
      if (props.value === undefined) {
        return
      }
      nextTick(() => {
        value.value = props.value
        // Another composition may have started since the previous commit.
        if (hasDraft()) {
          return
        }
        const nextValue = props.value === null ? '' : String(props.value)
        const textarea = getTextArea()
        if (textarea && textarea.value !== nextValue) {
          textarea.value = nextValue
        }
      })
    }

    const triggerChange = (e: any, currentValue: string) => {
      // A parent update can clear the draft while the browser is still composing.
      if (!props.changeOnComposing && (e as InputEvent).isComposing) {
        compositionStart.value ??= null
        compositionEndValueRef.value = null
        return
      }
      clearSkippedComposition(e)
      if (hasDraft()) {
        return
      }

      // Dedup: Firefox fires input event(s) AFTER compositionend with the same value.
      // Keep blocking until a genuinely different value arrives.
      if (compositionEndValueRef.value !== null) {
        if (currentValue === compositionEndValueRef.value) {
          return
        }
        compositionEndValueRef.value = null
      }

      const cutValue = resolveChangeValue(currentValue)
      const textarea = getTextArea()
      if (textarea && textarea.value !== cutValue) {
        textarea.value = cutValue
      }

      value.value = cutValue

      resolveOnChange(e.currentTarget, e, props.onChange as unknown as any, cutValue)
      syncControlledValue()
    }

    // =========================== Value Update ===========================
    const onInternalCompositionStart = () => {
      compositionStart.value = getTextArea()?.value ?? ''
      // Clear stale dedup marker from previous composition cycle
      compositionEndValueRef.value = null
    }

    const onInternalCompositionEnd = (e: any) => {
      compositionStart.value = undefined
      const currentValue = e.currentTarget.value
      // When changeOnComposing is true, the input event before compositionend
      // already fired onChange with the final value — skip to avoid duplicate.
      // When guard is on (default), the input event was blocked, so we must
      // trigger here as Chrome/Safari fire input BEFORE compositionend.
      // Also skip if value hasn't changed (e.g. composition cancelled via Esc).
      if (!props.changeOnComposing && currentValue !== formatValue.value) {
        if (isLazy.value) {
          updateDraftValue(currentValue)
        }
        else {
          triggerChange(e, currentValue)
        }
      }
      // Always set dedup ref after compositionend: Firefox fires input event(s)
      // after compositionend regardless of whether value changed or not
      if (!props.changeOnComposing && !isLazy.value) {
        compositionEndValueRef.value = currentValue
      }
    }

    const onInternalInput = (e: any) => {
      if (isLazy.value) {
        clearSkippedComposition(e)
        updateDraftValue(e.target.value)
      }
      props.onInput?.(e)
    }

    const onInternalChange = (e: any) => {
      triggerChange(e, e.target.value)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const { onPressEnter } = props
      if (e.key === KeyCodeStr.Enter && onPressEnter && !e.isComposing) {
        onPressEnter(e)
      }
      props?.onKeydown?.(e)
    }
    const handleFocus = (e: any) => {
      focused.value = true
      props?.onFocus?.(e)
    }

    const handleBlur = (e: any) => {
      focused.value = false
      props?.onBlur?.(e)
    }

    // ============================== Reset ===============================
    const handleReset = (e: MouseEvent) => {
      compositionStart.value = undefined
      compositionEndValueRef.value = null
      value.value = ''
      focus()
      resolveOnChange(getTextArea(), e, props.onChange as unknown as any)
    }

    const handleResize: TextAreaProps['onResize'] = (size) => {
      props?.onResize?.(size)
      if (getTextArea()?.style.height) {
        textareaResized.value = true
      }
    }
    return () => {
      // Keep the IME draft when an unrelated prop causes a re-render.
      const displayValue = hasDraft()
        ? getTextArea()?.value ?? formatValue.value
        : formatValue.value
      const {
        suffix,
        classNames,
        styles,
        prefixCls = 'vc-textarea',
        allowClear,
        autoSize,
        showCount,
        disabled,
        hidden,
        readOnly,
        onClear,
        maxLength,
      } = toRaw(props)
      const { style, restAttrs, className } = getAttrStyleAndClass(attrs)
      delete restAttrs.valueModifiers
      let suffixNode: any = suffix
      let dataCount: any
      if (countConfig.value.show) {
        if (countConfig.value.showFormatter) {
          dataCount = countConfig.value.showFormatter?.({
            value: formatValue.value,
            count: valueLength.value,
            maxLength: mergedMax.value,
          })
        }
        else {
          dataCount = `${valueLength.value}${hasMaxLength.value ? ` / ${mergedMax.value}` : ''}`
        }

        suffixNode = (
          <>
            {suffixNode}
            <span
              class={clsx(`${prefixCls}-data-count`, classNames?.count)}
              style={styles?.count}
            >
              {dataCount}
            </span>
          </>
        )
      }
      const isPureTextArea = !autoSize && !showCount && clearConfig.value.disabled

      const textareaProps = {
        onKeydown: handleKeyDown,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onCompositionstart: onInternalCompositionStart,
        onCompositionend: onInternalCompositionEnd,
      }
      // Read here and not in the slot below, which would track every prop for `BaseInput`
      const resizableProps = omit(toRaw(props), [
        'suffix',
        'classNames',
        'styles',
        'prefixCls',
        'allowClear',
        'autoSize',
        'showCount',
        'disabled',
        'hidden',
        'readOnly',
        'onClear',
        'maxLength',
        'onResize',
        'onChange',
        'onInput',
        'onKeydown',
        'onPressEnter',
        'onFocus',
        'onBlur',
        'changeOnComposing',
        'valueModifiers',
      ])
      return (
        <BaseInput
          ref={holderRef}
          value={displayValue}
          allowClear={allowClear}
          handleReset={handleReset}
          suffix={suffixNode}
          prefixCls={prefixCls}
          classNames={{
            ...classNames,
            affixWrapper: clsx(classNames?.affixWrapper, {
              [`${prefixCls}-show-count`]: showCount,
              [`${prefixCls}-textarea-allow-clear`]: !clearConfig.value.disabled,
            }),
          }}
          disabled={disabled}
          focused={focused.value}
          class={clsx(className, isOutOfRange.value && `${prefixCls}-out-of-range`)}
          style={{
            ...style,
            ...(textareaResized.value && !isPureTextArea ? { height: 'auto' } : {}),
          }}
          dataAttrs={{
            affixWrapper: {
              'data-count': typeof dataCount === 'string' ? dataCount : undefined,
            } as any,
          }}
          hidden={hidden}
          readOnly={readOnly}
          onClear={onClear}
        >
          <ResizableTextArea
            {...restAttrs}
            {...resizableProps}
            autoSize={autoSize}
            maxLength={maxLength}
            valueModifiers={valueModifiers.value}
            onInput={onInternalInput}
            onChange={onInternalChange}
            {
              ...textareaProps
            }
            class={clsx(classNames?.textarea)}
            style={{ resize: style?.resize, ...styles?.textarea }}
            disabled={disabled}
            value={displayValue}
            prefixCls={prefixCls}
            onResize={handleResize}
            ref={resizableTextAreaRef}
            readOnly={readOnly}
          />
        </BaseInput>
      )
    }
  },
  {
    name: 'TextArea',
    inheritAttrs: false,
  },
)

export default TextArea
