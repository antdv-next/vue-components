import type { CSSProperties, HTMLAttributes, TransitionProps, VNode } from 'vue'
import type { CollapsePanelProps } from './interface'
import { classNames as classnames, isNonNullable, isVueRenderable } from '@v-c/util'
import useId from '@v-c/util/dist/hooks/useId'
import KeyCode from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { computed, defineComponent, getCurrentInstance, ref, toRaw, Transition } from 'vue'
import PanelContent from './PanelContent'

// The content is a prop, so toggling another panel leaves what is mounted here alone.
// It renders the body as well: hydration only removes unexpected nodes inside of an element.
const PanelBody = defineComponent<{
  bodyClass?: string
  bodyStyle?: CSSProperties
  content?: CollapsePanelProps['children']
  version?: unknown
}>({
  name: 'PanelBody',
  props: ['bodyClass', 'bodyStyle', 'content', 'version'] as any,
  inheritAttrs: false,
  setup(props) {
    return () => {
      const { bodyClass, bodyStyle, content } = props
      return (
        <div class={bodyClass} style={bodyStyle}>
          {Array.isArray(content) ? content : [content]}
        </div>
      )
    }
  },
})

const defaults = {
  showArrow: true,
  classNames: {},
  styles: {},
} as any

const CollapsePanel = defineComponent<CollapsePanelProps>({
  name: 'CollapsePanel',
  inheritAttrs: false,
  setup(props = defaults, { attrs, expose }) {
    const disabled = computed(() => props.collapsible === 'disabled')
    const refWrapper = ref()
    const panelId = useId()
    const ifExtraExist = computed(
      () =>
        isNonNullable(props.extra) && typeof props.extra !== 'boolean',
    )

    const collapsibleProps = computed(() => {
      return {
        'onClick': () => {
          props.onItemClick?.(props.panelKey!)
        },
        'onKeydown': (e: KeyboardEvent) => {
          if (disabled.value || e.target !== e.currentTarget) {
            return
          }
          // A held key fires repeated keydown events; only the initial press should toggle
          if (
            e.key === 'Enter'
            || e.keyCode === KeyCode.ENTER
            || e.which === KeyCode.ENTER
          ) {
            if (!e.repeat) {
              props.onItemClick?.(props.panelKey!)
            }
          }
          else if (e.key === ' ') {
            // Keep preventing page scroll while space is held down
            e.preventDefault()
            if (!e.repeat) {
              props.onItemClick?.(props.panelKey!)
            }
          }
        },
        'role': props.accordion ? 'tab' : 'button',
        'aria-expanded': props.isActive,
        // The panel content is not mounted while collapsed, so only reference it when expanded
        'aria-controls': props.isActive ? panelId : undefined,
        'aria-disabled': disabled.value,
        'tabIndex': disabled.value ? -1 : 0,
      }
    })

    expose({
      ref: refWrapper,
    })

    const instance = getCurrentInstance()!
    let renderedVNode: VNode | undefined
    let wasActive = props.isActive
    let ownVersion = 0

    return () => {
      const {
        extra,
        prefixCls,
        isActive,
        class: className,
        expandIcon,
        forceRender,
        headerClass,
        collapsible,
        accordion,
        openMotion = {},
        onItemClick,
        classNames: customizeClassNames = {},
        showArrow = true,
        destroyOnHidden,
        styles = {},
        header,
        panelKey,
        children,
        ...restProps
      } = toRaw(props)
      // Only `Collapse` knows whether its parent has rendered, which may change what the
      // content reads. Without it, every render has to reach the content. Opening the panel
      // does as well, what the content reads may have changed while it was closed. So does a
      // render without a new vnode, which comes from something the user changed, e.g. in
      // `expandIcon`.
      if ((isActive && !wasActive) || renderedVNode === instance.vnode) {
        ownVersion += 1
      }
      wasActive = isActive
      renderedVNode = instance.vnode
      const { contentVersion } = attrs as any
      const bodyVersion = contentVersion === undefined ? {} : `${contentVersion}-${ownVersion}`

      const collapsePanelClassNames = classnames(
        `${prefixCls}-item`,
        {
          [`${prefixCls}-item-active`]: isActive,
          [`${prefixCls}-item-disabled`]: disabled.value,
        },
        className,
      )
      const headerClassName = classnames(
        headerClass,
        `${prefixCls}-header`,
        {
          [`${prefixCls}-collapsible-${collapsible}`]: !!collapsible,
        },
        customizeClassNames.header,
      )

      const headerProps: HTMLAttributes = {
        class: headerClassName,
        style: styles.header,
        ...(['header', 'icon'].includes(collapsible!)
          ? {}
          : collapsibleProps.value),
      }

      // ======================== Icon ========================
      const iconNodeInner
        = typeof expandIcon === 'function'
          ? (
              expandIcon(props)
            )
          : (
              <i class="arrow" />
            )
      const iconNode = isVueRenderable(iconNodeInner) && (
        <div
          class={classnames(`${prefixCls}-expand-icon`, customizeClassNames?.icon)}
          style={styles?.icon}
          {...(['header', 'icon'].includes(collapsible!)
            ? collapsibleProps.value
            : {})}
        >
          {iconNodeInner}
        </div>
      )

      const panelContent = (
        <PanelContent
          v-show={isActive}
          prefixCls={prefixCls}
          isActive={isActive}
          forceRender={forceRender}
          id={panelId}
          role={accordion ? 'tabpanel' : undefined}
          children={(
            <PanelBody
              bodyClass={classnames(`${prefixCls}-body`, customizeClassNames?.body)}
              bodyStyle={styles?.body}
              content={children}
              version={bodyVersion}
            />
          )}
        />
      )

      const transitionProps: TransitionProps = {
        appear: false,
        // leaveToClass: `${prefixCls}-panel-hidden`,
        ...openMotion,
      }

      const mergedRestProps = {
        ...restProps,
        ...omit(attrs as any, ['class', 'contentVersion']),
      }

      return (
        <div
          {...mergedRestProps as any}
          ref={refWrapper}
          class={collapsePanelClassNames}
        >
          <div {...headerProps}>
            {showArrow && iconNode}
            <span
              class={classnames(
                `${prefixCls}-title`,
                customizeClassNames?.title,
              )}
              style={styles?.title}
              {...(collapsible === 'header' ? collapsibleProps.value : {})}
            >
              {header}
            </span>
            {ifExtraExist.value && (
              <div class={`${prefixCls}-extra`}>{extra}</div>
            )}
          </div>

          <Transition {...transitionProps}>
            { !destroyOnHidden || isActive ? panelContent : null}
          </Transition>
        </div>
      )
    }
  },
})

export default CollapsePanel
