import type { CSSProperties } from 'vue'
import type { TextAreaProps } from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { clsx } from '@v-c/util'
import omit from '@v-c/util/dist/omit'
import { getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import raf from '@v-c/util/dist/raf'
import { computed, defineComponent, nextTick, onUnmounted, ref, shallowRef, toRaw, watch } from 'vue'
import calculateAutoSizeStyle from './calculateNodeHeight'

const RESIZE_START = 0 as const
const RESIZE_MEASURING = 1 as const
const RESIZE_STABLE = 2 as const

type ResizeState
  = | typeof RESIZE_START
    | typeof RESIZE_MEASURING
    | typeof RESIZE_STABLE

const ResizableTextArea = defineComponent<
  TextAreaProps
>(
  (props, { expose, attrs }) => {
    // =============================== Value ================================
    const internalValue = ref(props?.value ?? props?.defaultValue ?? '')
    watch(
      () => props.value,
      () => {
        internalValue.value = props.value
      },
    )
    const mergedValue = computed(() => internalValue.value ?? '')

    const onInternalInput = (e: any) => {
      if (props.value === undefined) {
        internalValue.value = e.target.value
      }
      props?.onInput?.(e)
      if (!props.valueModifiers?.lazy) {
        props?.onChange?.(e)
      }
    }

    const onInternalChange = (e: any) => {
      props?.onChange?.(e)
    }

    // ================================ Ref =================================
    const textareaRef = shallowRef<HTMLTextAreaElement>()
    expose({
      textArea: textareaRef,
    })

    // ============================== AutoSize ==============================
    const autoSizeData = computed(() => {
      const autoSize = props.autoSize
      if (autoSize && typeof autoSize === 'object') {
        return [autoSize.minRows, autoSize.maxRows]
      }

      return []
    })
    const minRows = computed(() => autoSizeData?.value?.[0])
    const maxRows = computed(() => autoSizeData?.value?.[1])

    // =============================== Resize ===============================
    const resizeState = ref<ResizeState>(RESIZE_STABLE)
    const autoSizeStyle = shallowRef<CSSProperties>({})
    const startResize = () => {
      resizeState.value = RESIZE_START
    }

    const needAutoSize = computed(() => !!props.autoSize)

    // Change to trigger resize measure
    watch(
      [
        () => props.value,
        minRows,
        maxRows,
        needAutoSize,
      ],
      async () => {
        await nextTick()
        if (needAutoSize.value) {
          startResize()
        }
      },
      {
        immediate: true,
        flush: 'post',
      },
    )

    watch(
      [resizeState, textareaRef],
      () => {
        if (!textareaRef.value) {
          return
        }
        if (resizeState.value === RESIZE_START) {
          resizeState.value = RESIZE_MEASURING
        }
        else if (resizeState.value === RESIZE_MEASURING) {
          const textareaStyles = calculateAutoSizeStyle(
            textareaRef.value!,
            false,
            minRows.value,
            maxRows.value,
          )

          // Safari has bug that text will keep break line on text cut when it's prev is break line.
          // ZombieJ: This not often happen. So we just skip it.
          // const { selectionStart, selectionEnd, scrollTop } = textareaRef.current;
          // const { value: tmpValue } = textareaRef.current;
          // textareaRef.current.value = '';
          // textareaRef.current.value = tmpValue;

          // if (document.activeElement === textareaRef.current) {
          //   textareaRef.current.scrollTop = scrollTop;
          //   textareaRef.current.setSelectionRange(selectionStart, selectionEnd);
          // }
          resizeState.value = RESIZE_STABLE
          autoSizeStyle.value = textareaStyles
        }
        else {
          // https://github.com/react-component/textarea/pull/23
          // Firefox has blink issue before but fixed in latest version.
        }
      },
    )
    // We lock resize trigger by raf to avoid Safari warning
    const resizeRafRef = shallowRef<number>()
    const cleanRaf = () => {
      raf.cancel(resizeRafRef.value!)
    }

    const onInternalResize = (size: { width: number, height: number }) => {
      if (resizeState.value === RESIZE_STABLE) {
        props?.onResize?.(size)
        if (props.autoSize) {
          cleanRaf()
          resizeRafRef.value = raf(() => {
            startResize()
          })
        }
      }
    }
    onUnmounted(() => {
      cleanRaf()
    })

    useResizeObserver(computed(() => {
      return !!(props.autoSize || props.onResize)
    }), textareaRef, onInternalResize)

    return () => {
      const {
        prefixCls,
        disabled,
        readOnly,
      } = toRaw(props)
      const { style, restAttrs, className } = getAttrStyleAndClass(attrs, {
        omits: ['onKeydown'],
      })
      // =============================== Render ===============================
      const mergedAutoSizeStyle = needAutoSize.value ? autoSizeStyle.value : null

      const mergedStyle: CSSProperties = {
        ...style,
        ...mergedAutoSizeStyle,
      }

      if (resizeState.value === RESIZE_START || resizeState.value === RESIZE_MEASURING) {
        mergedStyle.overflowY = 'hidden'
        mergedStyle.overflowX = 'hidden'
      }

      return (
        <textarea
          {...omit(restAttrs, ['readonly'])}
          {...omit(toRaw(props), [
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
            'onInput',
            'onChange',
            'valueModifiers',
            'defaultValue',
          ]) as any}
          // Set as a DOM property only, so SSR does not render a `defaultvalue` attribute
          {...(props.defaultValue !== undefined ? { '.defaultValue': props.defaultValue } : {})}
          readonly={restAttrs?.readonly ?? readOnly}
          ref={textareaRef}
          style={mergedStyle}
          class={clsx(
            prefixCls,
            className,
            {
              [`${prefixCls}-disabled`]: disabled,
            },
          )}
          disabled={disabled}
          value={mergedValue.value as string}
          onInput={onInternalInput}
          onChange={props.valueModifiers?.lazy ? onInternalChange : undefined}
        />
      )
    }
  },
  {
    name: 'ResizableTextArea',
    inheritAttrs: false,
  },
)

export default ResizableTextArea
