import type { EffectScope } from 'vue'
import type { PaginationProps } from './interface'
import type { PaginationItemProps } from './itemProps'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import { cloneElement } from '@v-c/util/dist/vnode'
// @ts-expect-error Some of these are only in Vue 3.6, or not in its types
import { computed, createDynamicComponent, Fragment, getCurrentScope, isVNode, queuePostFlushCb, shallowRef, watchEffect } from 'vue'
import isEnterOrSpaceKey from './isEnterOrSpaceKey'
import { getControlAttrs, getDelegatedAttrs, getItemProps, hasNativeActivation, isControlDisabled } from './itemProps'
import PaginationItem from './PaginationItem.vue'

interface ItemContent {
  /** For `<component :is>` */
  node: any
  /** The attributes that the element or vnode came with */
  ownProps: Record<string, any>
  /** An element has the semantics instead of the list item */
  isControl: boolean
  /** That element, unless it is made from a vnode */
  element?: HTMLElement
}

/** What an element had before it became a control: a given one can be rendered again. */
const elementProps = new WeakMap<Element, Record<string, any>>()

function getElementProps(element: Element) {
  let props = elementProps.get(element)
  if (!props) {
    props = {
      'href': element.getAttribute('href'),
      'aria-label': element.getAttribute('aria-label'),
      'type': element.getAttribute('type'),
      'disabled': element.hasAttribute('disabled'),
    }
    elementProps.set(element, props)
  }
  return props
}

function setAttrs(element: Element, attrs: Record<string, any>) {
  for (const key in attrs) {
    const value = attrs[key]
    if (value === undefined || value === false)
      element.removeAttribute(key)
    else
      element.setAttribute(key, value === true && key === 'disabled' ? '' : String(value))
  }
}

/** Vnodes are only there with the interop plugin. They get what they get in the Virtual DOM. */
function bindVNode(node: any, props: PaginationItemProps) {
  const ownProps = node.props || {}
  const disabled = isControlDisabled(props, ownProps)
  if (typeof node.type === 'string')
    return cloneElement(node, getControlAttrs(node.type, ownProps, props, disabled))
  if (node.type !== Fragment && typeof node.type !== 'symbol' && (props['aria-disabled'] !== undefined || disabled))
    return cloneElement(node, { disabled })
  return node
}

export function createPageNode(page: number): any {
  const link = document.createElement('a')
  link.rel = 'nofollow'
  link.textContent = String(page)
  return link
}

export function createIconNode(
  icon: any,
  props: PaginationProps,
  getButtonProps: () => { title?: string, class: string },
  isDisabled: () => boolean,
): any {
  if (typeof icon === 'function') {
    const iconProps = new Proxy(props, {
      get: (target, key) => key === 'disabled' ? isDisabled() : Reflect.get(target, key),
    })
    // Follows what it reads by itself, without `itemRender` running again
    const renderNode = useRenderNode()
    return createDynamicComponent(() => renderNode(icon, iconProps))
  }
  if (isVueRenderable(icon))
    return icon

  const button = document.createElement('button')
  button.type = 'button'
  button.tabIndex = -1
  watchEffect(() => setAttrs(button, getButtonProps()))
  return button
}

/**
 * `usePaginationItem` for Vapor. Listeners stay on the list item, as those of the content
 * run first and may stop the event. An element in it only gets the attributes.
 */
export default function usePaginationItem(getProps: () => PaginationItemProps, getChildren: () => any) {
  const renderNode = useRenderNode()
  const itemProps = computed(getProps)
  const content = shallowRef<ItemContent>()
  /** The element of the last run, not to be tracked by the next one */
  let element: HTMLElement | undefined

  const isDisabled = () => isControlDisabled(itemProps.value, content.value!.ownProps)

  // Cached, because the list of pages asks for the jumpers whenever the page changes. Content
  // that was unmounted cannot be shown again, but nothing reads this then, and Vue 3.6 forgets
  // the value of a computed that nothing reads.
  const item = computed(() => {
    let children: any
    let scope: EffectScope | undefined
    const next: ItemContent = { node: undefined, ownProps: {}, isControl: false }
    const getNode = () => {
      scope = getCurrentScope()
      children = getChildren()
      if (isVNode(children)) {
        next.ownProps = children.props || {}
        next.isControl = typeof children.type === 'string'
        return bindVNode(children, itemProps.value)
      }
      if (children instanceof HTMLElement) {
        const ownProps = getElementProps(children)
        next.ownProps = ownProps
        next.isControl = true
        next.element = children
        // Ends with this run of the function
        watchEffect(() => setAttrs(children, getControlAttrs(children.localName, ownProps, itemProps.value, isControlDisabled(itemProps.value, ownProps))))
      }
      return children
    }
    next.node = renderNode(getNode)
    if (!isVueRenderable(children)) {
      // Nothing will be mounted that could take along what the function has made
      scope?.stop()
      return null
    }

    content.value = next
    // An element that a function makes anew for the next page must not lose the focus
    if (element && element === document.activeElement) {
      const target = next.element ?? element.parentElement
      queuePostFlushCb(() => target?.isConnected && target.focus())
    }
    element = next.element
    return PaginationItem
  })

  /** The gap around a control is not a part of it. */
  const isOutside = (event: Event) => content.value!.isControl && event.target === event.currentTarget

  const handlers = {
    onClickCapture: (event: MouseEvent) => {
      if (!isOutside(event) && isDisabled()) {
        event.preventDefault()
        event.stopPropagation()
      }
    },
    onKeydownCapture: (event: KeyboardEvent) => {
      if (!isOutside(event) && isDisabled() && isEnterOrSpaceKey(event)) {
        event.preventDefault()
        event.stopPropagation()
      }
    },
    onClick: (event: MouseEvent) => {
      if (!isOutside(event))
        itemProps.value.onClick?.(event)
    },
    onKeydown: (event: KeyboardEvent) => {
      if (!isOutside(event) && !isDisabled() && !event.defaultPrevented && !hasNativeActivation(event.target))
        itemProps.value.onKeyDown?.(event)
    },
  }

  const getAttrs = () => ({
    ...getItemProps(itemProps.value),
    ...handlers,
    ...(content.value!.isControl ? {} : getDelegatedAttrs(itemProps.value, isDisabled())),
  })

  const itemBind: Record<string, any> = { getAttrs, getContent: () => content.value!.node }
  return [() => item.value, itemBind] as const
}
