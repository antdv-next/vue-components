import type { ReactiveEffectRunner, Slots, VNode, VNodeArrayChildren, VNodeProps } from 'vue'
import type { RefObject } from './createRef'
import { camelize, cloneVNode, Comment, effect, effectScope, Fragment, isVNode, queuePostFlushCb, stop, render as VueRender } from 'vue'
import { isDOM } from './Dom/findDOMNode'
import { filterEmpty } from './props-util'
import warning from './warning'

type NodeProps = Record<string, any>
  & Omit<VNodeProps, 'ref'> & { ref?: VNodeProps['ref'] | RefObject }

export function cloneElement<T, U>(
  vnode: VNode<T, U> | VNode<T, U>[],
  nodeProps: NodeProps = {},
  override = true,
  mergeRef = false,
): VNode<T, U> | null {
  let ele = vnode
  if (Array.isArray(vnode))
    ele = filterEmpty(vnode)[0]

  if (!ele)
    return null

  const node: any = cloneVNode(ele as VNode<T, U>, nodeProps as any, mergeRef)

  // cloneVNode内部是合并属性，这里改成覆盖属性
  node.props = (override ? { ...node.props, ...nodeProps } : node.props) as any
  warning(typeof node.props.class !== 'object', 'class must be string')
  return node
}

/**
 * The props of a node that is only read as data and never rendered (`<Option>`,
 * `<TreeNode>`...). Such a node keeps what the template wrote: `disable-checkbox` is not
 * camelized, and a bare `disabled` is an empty string.
 */
export function getNodeProps(node: VNode, booleanKeys: readonly string[] = []): Record<string, any> {
  const nodeProps: Record<string, any> = {}
  Object.entries(node.props || {}).forEach(([key, value]) => {
    const name = /^(?:data|aria)-/.test(key) ? key : camelize(key)
    nodeProps[name] = value === '' && booleanKeys.includes(name) ? true : value
  })
  return nodeProps
}

/** The content of a node that is only read as data, whatever way it was passed. */
export function getNodeChildren(node: VNode): any {
  const children = node.children as any
  if (typeof children === 'function') {
    return children()
  }
  if (children && typeof children === 'object' && 'default' in children) {
    return typeof children.default === 'function' ? children.default() : children.default
  }
  return children
}

export function cloneVNodes(vnodes: any, nodeProps = {}, override = true) {
  return vnodes.map((vnode: any) => cloneElement(vnode, nodeProps, override))
}

export function deepCloneElement<T, U>(
  vnode: VNode<T, U> | VNode<T, U>[],
  nodeProps: NodeProps = {},
  override = true,
  mergeRef = false,
): any {
  if (Array.isArray(vnode)) {
    return vnode.map((item: any) => deepCloneElement(item, nodeProps, override, mergeRef))
  }
  else {
    // 需要判断是否为vnode方可进行clone操作
    if (!isVNode(vnode))
      return vnode

    const cloned: any = cloneElement(vnode, nodeProps, override, mergeRef)
    if (Array.isArray(cloned.children))
      cloned.children = deepCloneElement(cloned.children as VNode<T, U>[])

    return cloned
  }
}

/**
 * Clone a vnode as one that was never mounted, so it can be rendered in a second place.
 *
 * `cloneVNode` also copies `el`. In an app created with `createSSRApp` a component vnode that
 * has an `el` adopts that DOM node instead of creating its own. The same goes for vnodes in
 * the props of a component (the `icon` of an avatar), which that component renders.
 */
export function cloneFreshVNode<T>(node: T, extraProps?: Record<string, any>): T {
  if (Array.isArray(node)) {
    return node.map(item => cloneFreshVNode(item)) as T
  }
  if (!isVNode(node)) {
    return node
  }
  const cloned = cloneVNode(node, extraProps)
  if (cloned.component) {
    cloned.el = null
    cloned.component = null
  }
  if (cloned.props && typeof cloned.type !== 'string') {
    const props: Record<string, any> = { ...cloned.props }
    for (const key in props) {
      if (isVNode(props[key])) {
        props[key] = cloneFreshVNode(props[key])
      }
    }
    cloned.props = props
  }
  if (Array.isArray(cloned.children)) {
    cloned.children = cloneFreshVNode(cloned.children)
    // Still holds the source children, without it Vue diffs `children`
    ;(cloned as any).dynamicChildren = null
  }
  return cloned as T
}

export function triggerVNodeUpdate(vm: VNode, attrs: Record<string, any>, dom: any) {
  VueRender(cloneVNode(vm, { ...attrs }), dom)
}

export function ensureValidVNode<T extends Array<unknown>>(slot: T | null) {
  return (slot || []).some((child) => {
    if (!isVNode(child))
      return true
    if (child.type === Comment)
      return false
    if (child.type === Fragment && !ensureValidVNode(child.children as VNodeArrayChildren))
      return false
    return true
  })
    ? slot
    : null
}

export function customRenderSlot(
  slots: Slots,
  name: string,
  props: Record<string, unknown>,
  fallback?: () => VNodeArrayChildren,
) {
  const slot = slots[name]?.(props)
  if (ensureValidVNode(slot as any))
    return slot

  return fallback?.()
}

export function resolveToElement(node: any) {
  if (!node) {
    return null
  }
  if (isDOM(node?.__$el)) {
    return node.__$el
  }
  if (isDOM(node)) {
    return node as HTMLElement
  }
  const exposed = node as any

  const nativeEl = exposed?.nativeElement
  if (isDOM(nativeEl?.value)) {
    return nativeEl.value
  }
  if (isDOM(nativeEl)) {
    return nativeEl
  }
  const exposedEl = exposed?.el
  if (isDOM(exposedEl?.value)) {
    return exposedEl.value
  }
  if (isDOM(exposedEl)) {
    return exposedEl
  }
  if (typeof exposed?.getElement === 'function') {
    const el = exposed.getElement()
    if (isDOM(el)) {
      return el as HTMLElement
    }
  }
  if (isDOM(exposed?.$el)) {
    return exposed.$el
  }
  else if (exposed.$el) {
    // A text/comment `$el` usually means a fragment/transition placeholder
    // whose real content is the next element sibling. But when the component
    // exposes an element contract (`nativeElement` / `el` / `getElement`)
    // that is simply not fulfilled yet — e.g. trigger's Popup before its
    // portal content mounts — the placeholder's sibling is an unrelated
    // host-tree element (the next Space.Compact item), so guessing there
    // steals the wrong element. Return null and let the caller retry.
    const hasElementContract
      = exposed.nativeElement != null
        || exposed.el != null
        || typeof exposed.getElement === 'function'
    const dom = exposed.$el
    if (!hasElementContract && (dom.nodeType === 3 || dom.nodeType === 8) && (dom as any).nextElementSibling)
      return (dom as any).nextElementSibling as HTMLElement
  }
  return null
}

/**
 * Create a function-ref callback that resolves the referenced node to a DOM
 * element before handing it to `apply`.
 *
 * Vue invokes function refs synchronously at patch time, while a component's
 * exposed template ref only lands in a post job. Depending on the version of
 * vue (vuejs/core#14985), the refs read here are either not tracked at all, or
 * tracked by the render that owns the function ref, which then renders a
 * second time only to call it again. So `resolve` runs in an effect of its
 * own: when the node is not resolvable yet, or when the refs it exposes
 * change, it is resolved again at the end of the same flush. A later
 * invocation (e.g. unmount) supersedes the effect.
 *
 * Create it once per element, not inside a render: vue does not call a
 * function ref that another one replaces, so its effect would never stop.
 */
export function createElementRef<T extends Element = HTMLElement>(
  apply: (element: T | null, node: any) => void,
  resolve: (node: any) => T | null = resolveToElement,
): (node: any) => void {
  let activeRunner: ReactiveEffectRunner | undefined
  return (node: any) => {
    if (activeRunner) {
      stop(activeRunner)
      activeRunner = undefined
    }

    if (!node) {
      apply(resolve(node), node)
      return
    }

    let element: T | null = null
    let pending = false
    let runner: ReactiveEffectRunner | undefined
    const resolveLater = () => {
      if (pending) {
        return
      }
      pending = true
      // Template refs are set earlier in this queue
      queuePostFlushCb(() => {
        pending = false
        if (runner && activeRunner === runner) {
          runner()
          apply(element, node)
        }
      })
    }

    // Detached: an app mounted inside a foreign scope must outlive that scope
    runner = effectScope(true).run(() => effect(() => {
      element = resolve(node)
    }, { scheduler: resolveLater }))
    activeRunner = runner

    if (element) {
      apply(element, node)
    }
    else {
      resolveLater()
    }
  }
}
