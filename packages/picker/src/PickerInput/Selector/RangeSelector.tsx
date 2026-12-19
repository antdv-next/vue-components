import type { VueNode } from '@v-c/util/dist/type'
import type { SetupContext } from 'vue'
import type { SelectorProps } from '../../interface'
import type { InputRef } from './Input'
import ResizeObserver from '@v-c/resize-observer'
import { clsx, isVueRenderable } from '@v-c/util'
import { computed, defineComponent, ref, toRaw, toRef, watch } from 'vue'
import { usePickerContext } from '../context'
import ClearIcon from './ClearIcon'
import useInputProps from './hooks/useInputHooks'
import useRootProps from './hooks/useRootProps'
import Icon from './Icon'
import Input from './Input'

export type SelectorIdType
  = | string
    | {
      start?: string
      end?: string
    }

export interface RangeSelectorProps<DateType = any> extends SelectorProps<DateType> {
  id?: SelectorIdType
  activeIndex: number | null
  separator?: VueNode
  value?: [DateType?, DateType?]
  onChange: (date: DateType, index?: number) => void
  disabled: [boolean, boolean]
  allHelp: boolean
  placeholder?: string | [string, string]
  invalid: [boolean, boolean]
  placement?: string
  onMouseDown?: (e: MouseEvent) => void
  autoFocus?: boolean
  tabIndex?: number | string
  onActiveInfo: (
    info: [activeInputLeft: number, activeInputRight: number, selectorWidth: number],
  ) => void
}

const RangeSelector = defineComponent(
  (
    props: RangeSelectorProps,
    { attrs, expose }: SetupContext,
  ) => {
    const pickerContext = usePickerContext()
    const prefixCls = toRef(() => pickerContext.value.prefixCls)
    const classNames = toRef(() => pickerContext.value.classNames)
    const styles = toRef(() => pickerContext.value.styles)

    const rtl = toRef(() => props.direction === 'rtl')

    // ========================== Id ==========================
    const ids = computed(() => {
      if (typeof props.id === 'string') {
        return [props.id]
      }
      const mergedId = props.id || {}
      return [mergedId.start, mergedId.end]
    })

    // ========================= Refs =========================
    const rootRef = ref<HTMLDivElement>()
    const inputStartRef = ref<InputRef>()
    const inputEndRef = ref<InputRef>()

    const getInput = (index: number) => [inputStartRef, inputEndRef][index]?.value

    expose({
      nativeElement: rootRef,
      // Exposed so `useFocusLock` can compare the actually focused element
      // against each field and pull focus back to the expected one.
      // 暴露给 `useFocusLock`，用于比较实际聚焦元素并把焦点拉回预期 field。
      get startInput() {
        return inputStartRef.value?.inputElement
      },
      get endInput() {
        return inputEndRef.value?.inputElement
      },
      focus: (options?: any) => {
        if (typeof options === 'object') {
          const { index = 0, ...rest } = options || {}
          getInput(index)?.focus(rest)
        }
        else {
          getInput(options ?? 0)?.focus()
        }
      },
      blur: () => {
        getInput(0)?.blur()
        getInput(1)?.blur()
      },
    })

    // ======================== Props =========================
    // Filter root-level events like onMouseEnter/onMouseLeave.
    const rootProps = useRootProps(props as any)

    // ===================== Placeholder ======================
    const mergedPlaceholder = computed(() =>
      Array.isArray(props.placeholder)
        ? props.placeholder
        : [props.placeholder, props.placeholder],
    )

    // ======================== Inputs ========================
    const inputPropsArgs = computed(() => {
      return {
        ...props,
        id: ids.value,
        placeholder: mergedPlaceholder.value,
      }
    })

    const [getInputProps] = useInputProps(inputPropsArgs as any)

    // ====================== ActiveBar =======================
    const activeBarStyle = ref<any>({
      position: 'absolute',
      width: 0,
    })

    const syncActiveOffset = () => {
      const input = getInput(props.activeIndex!)
      if (input && rootRef.value && input.nativeElement) {
        // Input component exposes nativeElement
        const inputRect = input.nativeElement.getBoundingClientRect()
        const parentRect = rootRef.value.getBoundingClientRect()
        const rectOffset = inputRect.left - parentRect.left
        activeBarStyle.value = {
          ...activeBarStyle.value,
          width: `${inputRect.width}px`,
          left: `${rectOffset}px`,
        }
        props.onActiveInfo?.([inputRect.left, inputRect.right, parentRect.width])
      }
    }

    watch(() => props.activeIndex, syncActiveOffset, { flush: 'post' })

    // ======================== Clear =========================
    const showClear = computed(() =>
      !props.clearConfig.disabled
      && isVueRenderable(props.clearConfig.clearIcon)
      && ((props.value?.[0] && !props.disabled?.[0]) || (props.value?.[1] && !props.disabled?.[1])),
    )

    // ======================= Disabled =======================
    const autoFocus = toRef(
      () => (props as any).autoFocus ?? (props as any).autofocus,
    )
    const tabIndex = toRef(
      () => (props as any).tabIndex ?? (props as any).tabindex,
    )
    const startAutoFocus = toRef(() => autoFocus.value && !props.disabled?.[0])
    const endAutoFocus = toRef(() => autoFocus.value && !startAutoFocus.value && !props.disabled?.[1])

    return () => {
      const {
        prefix,
        suffix,
        clearConfig,
        separator,
        disabled,
        invalid,
        onClick,
        onClear,
        onClearBlur,
        onClearKeyDown,
      } = toRaw(props)

      const rootDivProps = {
        ...rootProps.value,
        class: clsx(prefixCls.value, `${prefixCls.value}-range`, {
          [`${prefixCls.value}-focused`]: props.focused,
          [`${prefixCls.value}-disabled`]: disabled?.every(i => i),
          [`${prefixCls.value}-invalid`]: invalid?.some(i => i),
          [`${prefixCls.value}-rtl`]: rtl.value,
        }, attrs.class as string, props.class),
        style: { ...(attrs as any).style, ...props.style } as any,
        onClick: (event: MouseEvent) => {
          if (Array.isArray(onClick)) {
            onClick.forEach(fn => fn?.(event))
          }
          else {
            onClick?.(event)
          }
        },
        onMousedown: (e: MouseEvent) => {
          const target = e.target as HTMLElement
          if (
            target !== inputStartRef.value?.inputElement
            && target !== inputEndRef.value?.inputElement
          ) {
            e.preventDefault()
          }

          props.onMouseDown?.(e)
        },
      }

      return (
        <ResizeObserver onResize={syncActiveOffset}>
          <div
            {...rootDivProps}
            ref={rootRef}
          >
            {isVueRenderable(prefix) && (
              <div class={clsx(`${prefixCls.value}-prefix`, classNames.value.prefix)} style={styles.value.prefix}>
                {prefix}
              </div>
            )}
            <Input
              ref={inputStartRef}
              {...getInputProps(0)}
              class={`${prefixCls.value}-input-start`}
              autofocus={startAutoFocus.value}
              tabindex={tabIndex.value}
              data-range="start"
            />
            <div class={`${prefixCls.value}-range-separator`}>{separator ?? '~'}</div>
            <Input
              ref={inputEndRef}
              {...getInputProps(1)}
              class={`${prefixCls.value}-input-end`}
              autofocus={endAutoFocus.value}
              tabindex={tabIndex.value}
              data-range="end"
            />
            <div class={`${prefixCls.value}-active-bar`} style={activeBarStyle.value} />
            <Icon icon={suffix} />
            {showClear.value && (
              <ClearIcon
                icon={clearConfig.clearIcon}
                tabIndex={clearConfig.tabIndex}
                label={clearConfig.label}
                onClear={onClear!}
                onBlur={onClearBlur}
                onKeyDown={onClearKeyDown}
              />
            )}
          </div>
        </ResizeObserver>
      )
    }
  },
  {
    name: 'RangeSelector',
    inheritAttrs: false,
  },
)

export default RangeSelector
