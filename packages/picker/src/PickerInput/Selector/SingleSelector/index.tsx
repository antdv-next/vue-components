import type { SetupContext } from 'vue'
import type { InternalMode, SelectorProps } from '../../../interface'
import type { InputRef } from '../Input'
import { clsx, isVueRenderable } from '@v-c/util'
import { computed, defineComponent, ref, toRaw, toRef } from 'vue'
import { isSame } from '../../../utils/dateUtil'
import { pickProps } from '../../../utils/miscUtil'
import { usePickerContext } from '../../context'
import ClearIcon from '../ClearIcon'
import useInputProps, { getAriaDataKeys } from '../hooks/useInputHooks'
import useRootProps from '../hooks/useRootProps'
import Icon from '../Icon'
import Input from '../Input'
import MultipleDates from './MultipleDates'

export interface SingleSelectorProps<DateType extends object = any> extends SelectorProps<DateType> {
  id?: string
  value?: DateType[]
  onChange: (date: DateType[], source?: 'input' | 'remove') => void

  internalPicker: InternalMode

  disabled?: boolean

  /** All the field show as `placeholder` */
  allHelp?: boolean

  placeholder?: string

  // Invalid
  invalid?: boolean
  onInvalid: (valid: boolean) => void

  removeIcon?: any

  // Vue specific
  maxTagCount?: number | 'responsive'
  multiple?: boolean
  tagRender?: (props: {
    label: any
    value: DateType
    disabled: boolean
    onClose: (event?: MouseEvent) => void
    closable: boolean
  }) => any

  onMouseDown?: (e: MouseEvent) => void

  autoFocus?: boolean
  tabIndex?: number | string
}

/** Everything `useInputProps` reads. The other props are not for the input, so do not track them. */
const INPUT_PROPS = [
  'activeHelp',
  'activeIndex',
  'allHelp',
  'autoComplete',
  'disabled',
  'format',
  'generateConfig',
  'id',
  'inputReadOnly',
  'invalid',
  'locale',
  'maskFormat',
  'name',
  'onBlur',
  'onFocus',
  'onInputChange',
  'onInvalid',
  'onKeyDown',
  'onOpenChange',
  'onSubmit',
  'open',
  'picker',
  'placeholder',
  'preserveInvalidOnBlur',
  'required',
  'value',
]

const SingleSelector = defineComponent<SingleSelectorProps>(
  (
    props,
    { attrs, expose }: SetupContext,
  ) => {
    const rtl = toRef(() => props.direction === 'rtl')

    // ======================== Prefix ========================
    const ctx = usePickerContext()
    const prefixCls = toRef(() => ctx.value.prefixCls)
    const classNames = toRef(() => ctx.value.classNames)
    const styles = toRef(() => ctx.value.styles)

    // ========================= Refs =========================
    const rootRef = ref<HTMLDivElement>()
    const inputRef = ref<InputRef>()

    expose({
      nativeElement: rootRef,
      focus: (options?: FocusOptions) => {
        inputRef.value?.focus(options)
      },
      blur: () => {
        inputRef.value?.blur()
      },
    })

    // ======================== Props =========================
    // Filter props for root
    const rootProps = useRootProps(props as any)

    // ======================== Change ========================
    const onSingleChange = (date: any) => {
      props.onChange?.([date], 'input')
    }

    const onMultipleRemove = (date: any) => {
      const nextValues = (props.value || []).filter(
        oriDate =>
          oriDate
          && !isSame(
            props.generateConfig!,
            props.locale!,
            oriDate,
            date,
            props.internalPicker as InternalMode,
          ),
      )
      // An open popup keeps removal temporary until confirmation. Removing while
      // closed is final and submits through the explicit `remove` source.
      // popup 打开时仅保留临时删除值并等待确认；关闭时删除是最终操作，通过
      // 明确的 `remove` 来源提交。
      props.onChange?.(nextValues, props.open ? 'input' : 'remove')
    }

    // ======================== Inputs ========================
    const [getInputProps, getText] = useInputProps(
      computed(() => ({
        ...pickProps(props as any, INPUT_PROPS.concat(getAriaDataKeys(toRaw(props)))),
        'aria-required': !!(props as any)['aria-required'],
        'onChange': onSingleChange,
      })) as any,
      ({ valueTexts }) => ({
        value: valueTexts[0] || '',
        active: props.focused,
      }),
    )

    // ======================== Render ========================
    return () => {
      const {
        prefix,
        clearConfig,
        suffix,
        placeholder,
        onClick,
        onClear,
        onClearBlur,
        multiple,
        maxTagCount,
        removeIcon,
        tagRender,
        onMouseDown,
        value,
        disabled,
        invalid,
        autoFocus,
        tabIndex,
      } = toRaw(props)

      const showClear = !clearConfig.disabled
        && isVueRenderable(clearConfig.clearIcon)
        && !!value?.length
        && !disabled
      const clearNode = showClear && (
        <ClearIcon
          icon={clearConfig.clearIcon}
          tabIndex={clearConfig.tabIndex}
          label={clearConfig.label}
          onClear={onClear as any}
          onBlur={onClearBlur}
        />
      )

      // ======================= Multiple =======================
      const selectorNode = multiple
        ? (
            <>
              <MultipleDates
                prefixCls={prefixCls.value!}
                value={value as any[]}
                onRemove={onMultipleRemove}
                formatDate={getText}
                maxTagCount={maxTagCount}
                disabled={disabled}
                removeIcon={removeIcon}
                placeholder={placeholder}
                tagRender={tagRender}
              />
              <input
                class={`${prefixCls.value}-multiple-input`}
                value={(value || []).map(getText).join(',')}
                ref={inputRef as any}
                readonly
                autofocus={autoFocus}
                tabindex={tabIndex as any}
              />
              <Icon icon={suffix} />
              {clearNode}
            </>
          )
        : (
            <Input
              ref={inputRef}
              {...getInputProps()}
              autofocus={autoFocus}
              tabindex={tabIndex}
              suffix={suffix}
              clearIcon={clearNode}
              showActiveCls={false}
            />
          )

      return (
        <div
          {...rootProps.value}
          class={clsx(
            prefixCls.value,
            {
              [`${prefixCls.value}-multiple`]: multiple,
              [`${prefixCls.value}-focused`]: props.focused,
              [`${prefixCls.value}-disabled`]: disabled,
              [`${prefixCls.value}-invalid`]: invalid,
              [`${prefixCls.value}-rtl`]: rtl.value,
            },
            props.class,
            attrs.class as any,
          )}
          style={{ ...(attrs.style as any), ...props.style }}
          ref={rootRef}
          onClick={onClick as any}
          // Not lose current input focus
          onMousedown={(e) => {
            const { target } = e
            if (target !== inputRef.value?.inputElement) {
              e.preventDefault()
            }

            onMouseDown?.(e)
          }}
        >
          {isVueRenderable(prefix) && (
            <div
              class={clsx(`${prefixCls.value}-prefix`, classNames.value.prefix)}
              style={styles.value.prefix}
            >
              {prefix}
            </div>
          )}
          {selectorNode}
        </div>
      )
    }
  },
  {
    name: 'SingleSelector',
    inheritAttrs: false,
  },
)

export default SingleSelector
