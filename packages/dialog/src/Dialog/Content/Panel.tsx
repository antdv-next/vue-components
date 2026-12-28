import type { MouseEventHandler } from '@v-c/util/dist/EventInterface'
import type { CSSProperties } from 'vue'
import type { IDialogPropTypes } from '../../IDialogPropTypes'
import { classNames, clsx, isVueRenderable } from '@v-c/util'
import { useLockFocus } from '@v-c/util/dist/Dom/focus'
import { useFocusBoundaryProvider } from '@v-c/util/dist/Dom/focusBoundary'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, defineComponent, shallowRef, toRaw } from 'vue'
import { useGetRefContext } from '../../context'

export interface PanelProps extends Omit<IDialogPropTypes, 'getOpenCount'> {
  prefixCls: string
  ariaId?: string
  onMouseDown?: (e: MouseEvent) => void
  onMouseUp?: MouseEventHandler
  holderRef?: (el: HTMLDivElement) => void
  /** Used for focus lock. When true and open, focus will lock into the panel */
  isFixedPos?: boolean
}

export interface ContentRef {
  focus: () => void
}

const Panel = defineComponent<PanelProps>(
  (props, { expose, slots }) => {
    // ================================= Refs =================================
    const { setPanel } = useGetRefContext()
    const internalRef = shallowRef<HTMLDivElement>()
    const mergeRefFun = (el: HTMLDivElement) => {
      internalRef.value = el
      setPanel?.(el)
      props?.holderRef?.(el)
    }
    const [, registerAllowedElement] = useLockFocus(
      computed(() => !!props.visible && !!props.isFixedPos && props.focusTrap !== false),
      () => internalRef.value!,
    )
    useFocusBoundaryProvider({
      registerAllowedElement,
    })
    expose({
      focus: () => {
        internalRef.value?.focus?.({ preventScroll: true })
      },
    })
    return () => {
      const {
        width,
        height,
        footer,
        prefixCls,
        classNames: modalClassNames,
        styles: modalStyles,
        title,
        closable,
        closeIcon,
        bodyProps,
        bodyStyle,
        ariaId,
        style,
        className,
        onClose,
        onMouseDown,
        onMouseUp,
        modalRender,
      } = toRaw(props)
      // ================================ Style =================================
      const contentStyle: CSSProperties = {}
      if (width !== undefined) {
        contentStyle.width = getStylePxValue(width)
      }
      if (height !== undefined) {
        contentStyle.height = getStylePxValue(height)
      }

      // ================================ Render ================================
      const hasFooter = isVueRenderable(footer)
      const hasTitle = isVueRenderable(title)

      const footerNode = hasFooter
        ? (
            <div
              class={classNames(`${prefixCls}-footer`, modalClassNames?.footer)}
              style={{ ...modalStyles?.footer }}
            >
              {footer}
            </div>
          )
        : null

      const headerNode = hasTitle
        ? (
            <div class={classNames(`${prefixCls}-header`, modalClassNames?.header)} style={{ ...modalStyles?.header }}>
              <div
                class={clsx(`${prefixCls}-title`, modalClassNames?.title)}
                id={ariaId}
                // The title labels the dialog (`aria-labelledby`) and is also exposed as a heading
                // so assistive technologies can list and navigate to it (WCAG 1.3.1).
                role="heading"
                aria-level={2}
                style={{ ...modalStyles?.title }}
              >
                {title}
              </div>
            </div>
          )
        : null

      const closableOptions = typeof closable === 'object' && closable !== null ? closable : {}
      const closableObj = {
        ...closableOptions,
        // `closable` may only carry button attributes, so fall back unless it sets an icon itself
        closeIcon: closableOptions.closeIcon === undefined
          ? closeIcon ?? <span class={`${prefixCls}-close-x`} />
          : closableOptions.closeIcon,
      }

      const ariaProps = pickAttrs(closableObj, { aria: true, data: true })

      const closeBtnIsDisabled = typeof (closable) === 'object' && closable?.disabled

      const closerNode = closable
        ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              {...ariaProps}
              class={classNames(`${prefixCls}-close`, modalClassNames?.close)}
              style={modalStyles?.close}
              disabled={closeBtnIsDisabled}
            >
              {closableObj.closeIcon}
            </button>
          )
        : null

      const content = (
        <div
          class={classNames(`${prefixCls}-container`, modalClassNames?.container)}
          style={modalStyles?.container}
        >
          {closerNode}
          {headerNode}

          <div
            class={classNames(`${prefixCls}-body`, modalClassNames?.body)}
            style={{ ...bodyStyle, ...modalStyles?.body }}
            {...bodyProps}
          >
            {slots?.default?.()}
          </div>
          {footerNode}
        </div>
      )

      const renderContent = () => {
        return modalRender ? modalRender(content) : content
      }

      return (
        <div
          key="dialog-element"
          role="dialog"
          {
            ...{
              'aria-labelledby': hasTitle ? ariaId : null,
            } as any
          }
          aria-modal="true"
          ref={mergeRefFun}
          style={{ ...style, ...contentStyle }}
          class={[prefixCls, className]}
          onMousedown={onMouseDown}
          onMouseup={onMouseUp}
          tabindex={-1}
        >
          {renderContent()}
        </div>
      )
    }
  },
  {
    name: 'Panel',
    inheritAttrs: false,
  },
)

export default Panel
