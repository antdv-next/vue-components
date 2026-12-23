import type { ComputedRef } from 'vue'
import type { GenerateConfig } from '../../../generate'
import type { Locale, SelectorProps } from '../../../interface'
import type { SelectorIdType } from '../../interface'
import type { InputProps } from '../interface'
import { warning } from '@v-c/util'
import { computed } from 'vue'

export type { InputProps }

function formatValue<DateType>(
  value: DateType,
  {
    generateConfig,
    locale,
    format,
  }: {
    generateConfig: GenerateConfig<DateType>
    locale: Locale
    format: string | ((value: DateType) => string)
  },
): string {
  if (!value)
    return ''

  if (typeof format === 'function') {
    return format(value)
  }

  return generateConfig.locale.format(locale.locale, value, format) || String(value)
}

/** A single `id` is the one of the first input */
function getId(id: SelectorIdType | undefined, index?: number) {
  if (id && typeof id === 'object') {
    return index ? id.end : id.start
  }
  return index ? undefined : id
}

export type UseInputProps<DateType extends object = any> = Pick<
  SelectorProps<DateType>,
  | 'maskFormat'
  | 'format'
  | 'generateConfig'
  | 'locale'
  | 'preserveInvalidOnBlur'
  | 'inputReadOnly'
  | 'onSubmit'
  | 'onFocus'
  | 'onBlur'
  | 'onInputChange'
  | 'onInvalid'
  | 'onOpenChange'
  | 'onKeyDown'
  | 'activeHelp'
  | 'open'
  | 'picker'
  | 'role'
  | 'required'
  | 'name'
  | 'autoComplete'
> & {
  id?: SelectorIdType
  value?: (DateType | undefined)[]
  invalid?: boolean | [boolean, boolean]
  placeholder?: string | [string, string]
  disabled?: boolean | [boolean, boolean]

  // RangePicker only
  allHelp?: boolean
  activeIndex?: number | null
}

/**
 * `props` is read whenever something is needed of it, so pass an object that is always up to date.
 */
export default function useInputProps<DateType extends object = any>(
  props: UseInputProps<DateType>,
  onChange: (value: DateType, index?: number) => void,
) {
  // ======================== Parser ========================
  const parseDate = (str: string, formatStr: string) => {
    const { generateConfig, locale } = props
    const parsed = generateConfig.locale.parse(locale.locale, str, [formatStr])
    return parsed && generateConfig.isValidate(parsed) ? parsed : null
  }

  // ========================= Text =========================
  const getText = (date: DateType) => {
    const { locale, generateConfig } = props
    return formatValue(date, { locale, format: props.format[0], generateConfig })
  }

  // ========================= Size =========================
  const size = computed(() => {
    const { picker, generateConfig } = props
    const defaultSize = picker === 'time' ? 8 : 10
    const firstFormat = props.format[0]
    const length
      = typeof firstFormat === 'function'
        ? firstFormat(generateConfig.getNow()).length
        : firstFormat.length
    return Math.max(defaultSize, length) + 2
  })

  // ======================= Validate =======================
  const validateFormat = (text: string) => {
    const { format } = props
    for (let i = 0; i < format.length; i += 1) {
      const singleFormat = format[i]

      // Only support string type
      if (typeof singleFormat === 'string') {
        const parsed = parseDate(text, singleFormat)

        if (parsed) {
          return parsed
        }
      }
    }

    return false
  }

  // ======================== Input =========================
  /** `index` is for RangePicker, whose props are pairs. Call it once for each input. */
  const createInputProps = (
    index?: number,
    getAttrs?: () => Record<string, any>,
    isActive = () => props.activeIndex === index,
  ): ComputedRef<InputProps> => {
    function getProp<T>(propValue: T | T[]): T {
      return index !== undefined ? (propValue as T[])?.[index] : (propValue as T)
    }

    // The same ones for the whole life of the input
    const handlers = {
      validateFormat: (text: string) => !!validateFormat(text),
      onFocus: (event: FocusEvent) => {
        props.onFocus(event, index)
      },
      onBlur: (event: FocusEvent) => {
        // Blur do not trigger close
        // Since it may focus to the popup panel
        props.onBlur(event, index)
      },
      onSubmit: () => {
        props.onSubmit()
      },
      // Get validate text value
      onChange: (text: string) => {
        props.onInputChange()

        const parsed = validateFormat(text)

        if (parsed) {
          props.onInvalid(false, index)
          onChange(parsed, index)
          return
        }

        // Tell outer that the value typed is invalid.
        // If text is empty, it means valid.
        props.onInvalid(!!text, index)
      },
      onHelp: () => {
        props.onOpenChange(true, { index })
      },
      onKeyDown: (event: KeyboardEvent) => {
        let prevented = false

        props.onKeyDown?.(event, () => {
          if (process.env.NODE_ENV !== 'production') {
            warning(
              false,
              '`preventDefault` callback is deprecated. Please call `event.preventDefault` directly.',
            )
          }
          prevented = true
        })

        if (!event.defaultPrevented && !prevented) {
          switch (event.key) {
            case 'Escape':
              props.onOpenChange(false, { index })
              break
            case 'Enter':
              if (!props.open) {
                props.onOpenChange(true)
              }
              break
          }
        }
      },
    }

    return computed(() => {
      const { activeHelp, activeIndex, allHelp, id, value } = props

      return {
        ...handlers,
        inputAttrs: {
          role: props.role,
          ...getAttrs?.(),
          name: props.name,
          size: size.value,
          id: getId(id, index),
          placeholder: getProp(props.placeholder),
          readOnly: props.inputReadOnly,
          required: props.required,
          disabled: getProp(props.disabled),
        },
        autoComplete: props.autoComplete,
        format: props.maskFormat,
        preserveInvalidOnBlur: props.preserveInvalidOnBlur,
        value: getText(value?.[index ?? 0] as DateType),
        invalid: getProp(props.invalid),
        active: isActive(),
        helped: allHelp || (activeHelp && activeIndex === index),
      }
    })
  }

  return [createInputProps, getText] as const
}
