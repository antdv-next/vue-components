import type { InputFocusOptions } from '@v-c/util/dist/Dom/focus'
import type { HolderRef } from './BaseInput'
import type { InputProps } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import { triggerFocus } from '@v-c/util/dist/Dom/focus'
import { KeyCodeStr } from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { toPropsRefs } from '@v-c/util/dist/props-util'
import { computed, defineComponent, nextTick, shallowRef, toRaw, watch } from 'vue'
import BaseInput from './BaseInput'
import useCount from './hooks/useCount.ts'
import { resolveOnChange } from './utils/commonUtils'

const defaults = {
  prefixCls: 'vc-input',
  type: 'text',
} as any
const Input = defineComponent<
  InputProps
>(
  (props = defaults, { slots, expose, attrs }) => {
    const focused = shallowRef(false)
    const keyLockRef = shallowRef(false)
    // Track the value emitted by compositionEnd to dedup Firefox's subsequent input event
    const compositionEndValueRef = shallowRef<string | null>(null)
    const { count, showCount } = toPropsRefs(props, 'count', 'showCount')

    const onChange = (e: Event) => {
      props?.onChange?.(e as any)
    }
    const valueModifiers = computed(() => (
      props.valueModifiers ?? (attrs as Record<string, any>).valueModifiers
    ))
    const isLazy = computed(() => !!valueModifiers.value?.lazy)

    const inputRef = shallowRef<HTMLInputElement>()
    const holderRef = shallowRef<HolderRef>()

    const focus = (option?: InputFocusOptions) => {
      if (inputRef.value) {
        triggerFocus(inputRef.value, option)
      }
    }

    // ====================== Value =======================
    const value = shallowRef(props?.value ?? props?.defaultValue)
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
          compositionStart.value = nextValue === inputRef.value?.value ? null : undefined
        }
      },
    )
    const formatValue = computed(() => value.value === undefined || value.value === null ? '' : String(value.value))

    // =================== Select Range ===================
    const selection = shallowRef<[start: number, end: number] | null>(null)
    watch(
      selection,
      (newSelection) => {
        if (newSelection && inputRef.value) {
          inputRef.value.setSelectionRange(...newSelection)
        }
      },
    )

    // ====================== Count =======================
    const countConfig = useCount(count as any, showCount as any)
    const mergedMax = computed(() => countConfig?.value?.max || props?.maxLength)
    const valueLength = computed(() => countConfig.value?.strategy?.(formatValue.value) ?? 0)

    const isOutOfRange = computed(() => !!mergedMax.value && valueLength.value > mergedMax.value)

    // ======================= Ref ========================
    expose({
      focus,
      blur: () => {
        inputRef.value?.blur?.()
      },
      setSelectionRange: (
        start: number,
        end: number,
        direction?: 'forward' | 'backward' | 'none',
      ) => {
        inputRef.value?.setSelectionRange(start, end, direction)
      },
      select: () => {
        inputRef.value?.select()
      },
      input: inputRef,
      nativeElement: computed(() => holderRef.value?.nativeElement || inputRef.value),
    })

    watch(
      () => props.disabled,
      () => {
        if (keyLockRef.value) {
          keyLockRef.value = false
        }
        focused.value = focused.value && props.disabled ? false : focused.value
      },
      {
        immediate: true,
      },
    )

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
      const config = countConfig.value

      if (
        compositionStart.value === undefined
        && config?.exceedFormatter
        && config.max
        && config.strategy(currentValue) > config.max
      ) {
        cutValue = config.exceedFormatter(currentValue, {
          max: config.max,
        })

        if (currentValue !== cutValue) {
          selection.value = [
            inputRef.value?.selectionStart || 0,
            inputRef.value?.selectionEnd || 0,
          ]
        }
      }
      return cutValue
    }

    const updateDraftValue = (currentValue: string) => {
      const cutValue = resolveChangeValue(currentValue)
      value.value = cutValue

      if (inputRef.value && inputRef.value.value !== cutValue) {
        inputRef.value.value = cutValue
      }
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
        if (inputRef.value && inputRef.value.value !== nextValue) {
          inputRef.value.value = nextValue
        }
      })
    }

    const triggerChange = (
      e: Event | CompositionEvent,
      currentValue: string,
    ) => {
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

      if (props.value === undefined) {
        value.value = cutValue
      }

      if (inputRef.value) {
        resolveOnChange(inputRef.value, e, onChange, cutValue)
      }
      syncControlledValue()
    }

    const onInternalInput = (e: Event) => {
      if (isLazy.value) {
        clearSkippedComposition(e)
        updateDraftValue((e.target as HTMLInputElement).value)
        return
      }
      triggerChange(e, (e.target as HTMLInputElement).value)
    }

    const onInternalChange = (e: Event) => {
      triggerChange(e, (e.target as HTMLInputElement).value)
    }

    const onInternalCompositionStart = (e: CompositionEvent) => {
      compositionStart.value = (e.target as HTMLInputElement).value
      // Clear stale dedup marker from previous composition cycle
      compositionEndValueRef.value = null
      props?.onCompositionStart?.(e as any)
    }

    const onInternalCompositionEnd = (e: CompositionEvent) => {
      compositionStart.value = undefined
      const currentValue = (e.target as HTMLInputElement).value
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
      props?.onCompositionEnd?.(e as any)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === KeyCodeStr.Enter
        && !keyLockRef.value
        && !e.isComposing
      ) {
        keyLockRef.value = true
        props.onPressEnter?.(e)
      }
      props?.onKeyDown?.(e)
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        keyLockRef.value = false
      }
      props?.onKeyUp?.(e)
    }

    const handleFocus = (e: FocusEvent) => {
      focused.value = true
      props?.onFocus?.(e)
    }

    const handleBlur = (e: FocusEvent) => {
      if (keyLockRef.value) {
        keyLockRef.value = false
      }
      focused.value = false
      props?.onBlur?.(e)
    }

    const handleReset = (e: MouseEvent) => {
      compositionStart.value = undefined
      compositionEndValueRef.value = null
      if (props.value === undefined) {
        value.value = ''
      }
      focus()
      if (inputRef.value) {
        resolveOnChange(inputRef.value, e, onChange)
      }
    }

    // `slots` is not reactive, so this has to be read in render
    const getMergedAllowClear = () => {
      if (!props.allowClear) {
        return props.allowClear
      }

      const clearIcon = slots.clearIcon?.()

      if (clearIcon) {
        return {
          ...(typeof props.allowClear === 'object' ? props.allowClear : {}),
          clearIcon,
        }
      }

      return props.allowClear
    }

    return () => {
      // Keep the IME draft when an unrelated prop causes a re-render.
      const displayValue = hasDraft()
        ? inputRef.value?.value ?? formatValue.value
        : formatValue.value
      const {
        autoComplete,
        prefixCls = defaults.prefixCls,
        disabled,
        htmlSize,
        classNames,
        styles,
        suffix,
        type = defaults.type,
        classes,
        readOnly,
        hidden,
        dataAttrs,
        components,
      } = toRaw(props)
      const {
        class: className,
        style,
        ...restAttrs
      } = attrs as Record<string, any>
      delete restAttrs.valueModifiers
      const mergedClassName = className ?? (props as any).class
      const mergedStyle = style ?? (props as any).style

      const prefixNode = slots.prefix?.() ?? props.prefix
      const suffixNode = slots.suffix?.() ?? suffix
      const addonBefore = slots.addonBefore?.() ?? props.addonBefore
      const addonAfter = slots.addonAfter?.() ?? props.addonAfter

      const config = countConfig.value
      const hasMaxLength = Number(mergedMax.value) > 0
      let mergedSuffix = suffixNode
      if (isVueRenderable(suffixNode) || config?.show) {
        const dataCount = config?.showFormatter
          ? config.showFormatter({
              value: formatValue.value,
              count: valueLength.value,
              maxLength: mergedMax.value,
            })
          : `${valueLength.value}${hasMaxLength ? ` / ${mergedMax.value}` : ''}`

        mergedSuffix = (
          <>
            {config?.show && (
              <span
                class={clsx(
                  `${prefixCls}-show-count-suffix`,
                  {
                    [`${prefixCls}-show-count-has-suffix`]: isVueRenderable(suffixNode),
                  },
                  classNames?.count,
                )}
                style={styles?.count}
              >
                {dataCount}
              </span>
            )}
            {suffixNode}
          </>
        )
      }

      const otherProps = omit(
        toRaw(props) as any,
        [
          'prefixCls',
          'onPressEnter',
          'addonBefore',
          'addonAfter',
          'prefix',
          'suffix',
          'allowClear',
          'defaultValue',
          'showCount',
          'count',
          'classes',
          'htmlSize',
          'styles',
          'classNames',
          'onClear',
          'dataAttrs',
          'components',
          'hidden',
          'readOnly',
          'value',
          'type',
          'class',
          'style',
          'onFocus',
          'onBlur',
          'onChange',
          'onKeyDown',
          'onKeyUp',
          'onCompositionStart',
          'onCompositionEnd',
          'onInput',
          'changeOnComposing',
          'valueModifiers',
        ],
      )

      const inputElement = (
        <input
          {...restAttrs}
          {...otherProps}
          autocomplete={autoComplete}
          ref={inputRef}
          value={displayValue}
          onInput={onInternalInput}
          onChange={isLazy.value ? onInternalChange : undefined}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onKeydown={handleKeyDown}
          onKeyup={handleKeyUp}
          class={clsx(
            prefixCls,
            {
              [`${prefixCls}-disabled`]: disabled,
            },
            classNames?.input,
          )}
          style={styles?.input}
          size={htmlSize}
          type={type}
          maxlength={props.maxLength}
          onCompositionstart={onInternalCompositionStart}
          onCompositionend={onInternalCompositionEnd}
          disabled={disabled}
          readonly={readOnly}
        />
      )

      return (
        <BaseInput
          ref={holderRef as any}
          value={displayValue}
          prefixCls={prefixCls}
          class={clsx(mergedClassName as any, isOutOfRange.value && `${prefixCls}-out-of-range`)}
          style={mergedStyle as any}
          allowClear={getMergedAllowClear() as any}
          handleReset={handleReset}
          suffix={mergedSuffix}
          prefix={prefixNode}
          addonBefore={addonBefore}
          addonAfter={addonAfter}
          focused={focused.value}
          triggerFocus={focus}
          disabled={disabled}
          readOnly={readOnly}
          classNames={classNames}
          styles={styles}
          dataAttrs={dataAttrs}
          components={components}
          hidden={hidden}
          onClear={props.onClear}
          classes={classes}
        >
          {inputElement}
        </BaseInput>
      )
    }
  },
  {
    name: 'Input',
    inheritAttrs: false,
  },
)

export default Input
