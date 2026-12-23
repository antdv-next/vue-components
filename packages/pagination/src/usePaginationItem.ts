import type { VNode } from 'vue'
import type { PaginationProps } from './interface'
import type { PaginationItemProps } from './itemProps'
import { isVueRenderable } from '@v-c/util/dist/is'
import { cloneElement } from '@v-c/util/dist/vnode'
import { Fragment, h, isVNode } from 'vue'
import isEnterOrSpaceKey from './isEnterOrSpaceKey'
import { getControlAttrs, getDelegatedAttrs, getItemProps, hasNativeActivation, isControlDisabled } from './itemProps'

type Handler<E> = ((event: E) => void) | ((event: E) => void)[] | undefined

function callHandler<E>(handler: Handler<E>, event: E) {
  if (Array.isArray(handler)) {
    handler.forEach(fn => fn?.(event))
  }
  else {
    handler?.(event)
  }
}

/**
 * Merge semantics onto DOM controls, preserving delegated interaction when a
 * custom renderer cannot be assumed to forward DOM props.
 */
function PaginationItem(props: PaginationItemProps, children: any): VNode {
  const { onClick, onKeyDown } = props

  const element = isVNode(children) ? children : null
  const elementProps: Record<string, any> = element?.props || {}
  const controlDisabled = isControlDisabled(props, elementProps)

  // Only DOM elements can reliably receive merged interaction props. Custom
  // components may not forward them, and Fragments host no DOM node, so retain
  // delegated interaction for those renderers and plain content.
  if (!element || typeof element.type !== 'string') {
    const isComponent = !!element
      && element.type !== Fragment
      && (typeof element.type === 'object' || typeof element.type === 'function')
    const content
      = isComponent && (props['aria-disabled'] !== undefined || controlDisabled)
        ? cloneElement(element!, { disabled: controlDisabled })
        : children

    return h('li', {
      ...getItemProps(props),
      onClickCapture: (event: MouseEvent) => {
        if (controlDisabled) {
          event.preventDefault()
          event.stopPropagation()
        }
      },
      onKeydownCapture: (event: KeyboardEvent) => {
        if (controlDisabled && isEnterOrSpaceKey(event)) {
          event.preventDefault()
          event.stopPropagation()
        }
      },
      onClick,
      onKeydown: (event: KeyboardEvent) => {
        if (
          !controlDisabled
          && !event.defaultPrevented
          && !hasNativeActivation(event.target)
        ) {
          onKeyDown?.(event)
        }
      },
      ...getDelegatedAttrs(props, controlDisabled),
    }, [content])
  }

  const control = cloneElement(element, {
    ...getControlAttrs(element.type, elementProps, props, controlDisabled),
    onClick: (event: MouseEvent) => {
      if (controlDisabled) {
        event.preventDefault()
        return
      }
      callHandler(elementProps.onClick, event)
      if (!event.cancelBubble) {
        onClick?.(event)
      }
    },
    onKeydown: (event: KeyboardEvent) => {
      if (controlDisabled) {
        if (isEnterOrSpaceKey(event)) {
          event.preventDefault()
        }
        return
      }
      callHandler(elementProps.onKeydown ?? elementProps.onKeyDown, event)
      if (event.defaultPrevented || event.cancelBubble) {
        return
      }
      // Native controls provide their own keyboard click synthesis. Activating
      // them here as well would fire twice.
      if (!hasNativeActivation(event.target)) {
        onKeyDown?.(event)
      }
    },
    onKeyDown: undefined,
  })

  return h('li', getItemProps(props), [control])
}

/** The default node of a page. */
export function createPageNode(page: number): any {
  return h('a', { rel: 'nofollow' }, [page])
}

/** The icon of an item that is no page. A function gets the props of the pagination. */
export function createIconNode(
  icon: any,
  props: PaginationProps,
  getButtonProps: () => { title?: string, class: string },
  _isDisabled: () => boolean,
): any {
  if (typeof icon === 'function')
    return h(icon, { ...props })
  return isVueRenderable(icon) ? icon : h('button', { type: 'button', tabindex: -1, ...getButtonProps() })
}

/**
 * The list item around what `getChildren` returns, for `<component :is>`, or `null` if that
 * is nothing. `getChildren` is called once per render, and creates its default node itself.
 *
 * Here the item is a vnode, because its attributes depend on what users render in it, and
 * it needs no component. Vapor uses `usePaginationItem.vapor.ts` in its place.
 */
export default function usePaginationItem(getProps: () => PaginationItemProps, getChildren: () => any) {
  const getItem = (): any => {
    const children = getChildren()
    return isVueRenderable(children) ? PaginationItem(getProps(), children) : null
  }
  // Vapor needs a `v-bind` next to it. With an object, Vue would merge the props of the vnode again.
  return [getItem, undefined as unknown as Record<string, any>] as const
}
