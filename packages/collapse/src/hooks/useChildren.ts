import type { VueNode } from '@v-c/util/dist/type'
import type { RendererElement, RendererNode, Slots, VNode } from 'vue'
import type { CollapsePanelProps, Key } from '../interface'
import type { PanelsProps } from './useItems'
import { toArray } from '@v-c/util/dist/Children/toArray'
import { isEmptyElement } from '@v-c/util/dist/props-util'
import { cloneElement } from '@v-c/util/dist/vnode'
import { mergeSemanticClassNames, mergeSemanticStyles } from './useItems'

interface ChildrenSlots {
  default?: () => VueNode
}

/**
 * @deprecated The next major version will be removed
 */
function getNewChild(
  child: VNode<RendererNode, RendererElement, CollapsePanelProps>,
  index: number,
  props: PanelsProps,
  isPanelActive: (key: Key) => boolean,
) {
  if (isEmptyElement(child) || !child)
    return null

  if (
    typeof child === 'boolean'
    || typeof child === 'number'
    || typeof child === 'string'
  ) {
    return child
  }

  const {
    prefixCls,
    accordion,
    collapsible,
    onItemClick,
    openMotion,
    expandIcon,
    classNames: collapseClassNames,
    styles: collapseStyles,
    destroyOnHidden,
  } = props

  const key = child.key || String(index)

  const {
    header,
    headerClass,
    collapsible: childCollapsible,
    onItemClick: childOnItemClick,
    destroyOnHidden: childDestroyOnHidden,
    classNames: childClassNames,
    styles: childStyles,
  } = child.props || {}

  const mergeCollapsible = childCollapsible ?? collapsible

  const handleItemClick = (value: Key) => {
    if (mergeCollapsible === 'disabled')
      return
    onItemClick?.(value)
    childOnItemClick?.(value)
  }

  const childProps = {
    key,
    panelKey: key,
    header,
    headerClass,
    classNames: mergeSemanticClassNames(collapseClassNames, childClassNames),
    styles: mergeSemanticStyles(collapseStyles, childStyles),
    isActive: isPanelActive(key as Key),
    prefixCls,
    destroyOnHidden: childDestroyOnHidden ?? destroyOnHidden,
    openMotion,
    accordion,
    children: (child.children as ChildrenSlots)?.default?.(),
    onItemClick: handleItemClick,
    expandIcon,
    collapsible: mergeCollapsible,
  }

  Object.keys(childProps).forEach((propName) => {
    if (
      typeof childProps[propName as keyof typeof childProps] === 'undefined'
    ) {
      delete childProps[propName as keyof typeof childProps]
    }
  })

  return cloneElement(child, childProps)
}

/**
 * The panels given as child elements, which only the Virtual DOM can read. Vapor uses
 * `useChildren.vapor.ts` in its place.
 */
export default function useChildren(slots: Slots) {
  return (props: PanelsProps, isPanelActive: (key: Key) => boolean): any =>
    toArray(slots.default?.()).map((target, index) =>
      getNewChild(target as any, index, props, isPanelActive),
    )
}
