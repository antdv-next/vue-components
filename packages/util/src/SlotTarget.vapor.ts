import type { VNode } from 'vue'
import type { Block } from './SlotRoot.vapor'
import type { SlotTargetProps } from './SlotTarget'
// @ts-expect-error Some of these are only in Vue 3.6
import { camelize, cloneVNode, computed, createComponent, createSlot, effectScope, Fragment, isVNode, mergeProps, onMounted, onScopeDispose, restoreCurrentInstance, setCurrentInstance, toHandlerKey, VaporTransition } from 'vue'
import { addProps, isApart, isMade, isPassed, keepPassed, onPassed } from './createNode.vapor'
import { teleportFlag, trackRoots } from './SlotRoot.vapor'
import { warningOnce } from './warning'

const transitionProps = { css: false }

/**
 * Only a Transition passes its attributes on to the content of a slot. This one
 * has no props, or it would keep `name` and `type` for itself, and never animates.
 */
const Fallthrough = Object.assign(
  (_props: any, context: any) => VaporTransition(transitionProps, context),
  VaporTransition,
  // The flag is for `createNode`
  { props: [], isSlotTarget: true },
)

/** `ELEMENT` and `COMPONENT` of Vue's `ShapeFlags`. */
const elementOrComponent = 7

/** The vnodes with `props` on the first element or component, or nothing if there is none. */
function bindFirst(nodes: any, props: Record<string, any>): any[] | undefined {
  if (!Array.isArray(nodes))
    return
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    if (!isVNode(node))
      continue
    let bound: VNode | undefined
    if (node.shapeFlag & elementOrComponent) {
      bound = cloneVNode(node, props)
    }
    else if (node.type === Fragment) {
      const children = bindFirst(node.children, props)
      if (children)
        bound = replaceChildren(cloneVNode(node), children)
    }
    if (bound)
      return nodes.map((item, index) => index === i ? bound : item)
  }
}

function replaceChildren(vnode: any, children: any[]) {
  // The compiler's hints are about the former ones
  return Object.assign(vnode, { children, dynamicChildren: null, patchFlag: 0 })
}

/**
 * Works around Vue: a slot from a Virtual DOM parent does not get the attributes of
 * the Transition it is in while it has the hooks of one of the Virtual DOM. Those are
 * there if the parent has this component in a `<Transition>`, or in another target.
 * They are asked for a copy for each vnode before it is rendered, which is the last
 * moment to add something to it. Returns whether there is such a slot.
 */
function bindInteropSlots(block: any, getProps: () => Record<string, any>): boolean {
  if (Array.isArray(block))
    return block.map(item => bindInteropSlots(item, getProps)).includes(true)
  if (!block || block instanceof Node || 'block' in block)
    return false
  if (!block.slotState)
    return bindInteropSlots(block.nodes, getProps)

  const done = new WeakSet<object>()
  const wrapped = new WeakMap<object, any>()
  const wrap = (hooks: any) => {
    if (!hooks?.clone || hooks.__vapor || done.has(hooks))
      return hooks
    let result = wrapped.get(hooks)
    if (!result) {
      result = {
        ...hooks,
        clone(vnode: any) {
          if (!done.has(vnode)) {
            done.add(vnode)
            const children = bindFirst(vnode.children, getProps())
            if (children)
              replaceChildren(vnode, children)
          }
          return hooks.clone(vnode)
        },
      }
      wrapped.set(hooks, result)
      done.add(result)
    }
    return result
  }
  let current = wrap(block.$transition)
  Object.defineProperty(block, '$transition', {
    configurable: true,
    enumerable: true,
    get: () => current,
    set: hooks => current = wrap(hooks),
  })
  return true
}

/** `SLOT`, and `FORWARDED | TRANSITION`, of Vue's `VaporFragment` flags. */
const slotFlag = 128
const inTransitionFlags = 4100

/** Vue does not pass attributes on to what a component has in a slot of its own or teleports. */
function endsRoot(fragment: any) {
  const flags = fragment.__vf ?? 0
  return !!(flags & teleportFlag) || (!!(flags & slotFlag) && (flags & inTransitionFlags) !== inTransitionFlags)
}

function isEmptyBlock(block: any) {
  return !block || block instanceof Comment || (block instanceof Text && !block.data)
}

/**
 * The only one in a block, as what counts as its root. `null` if there is something else,
 * `undefined` if there is nothing for us to do.
 *
 * In the slot of the target itself, the Virtual DOM looks through lists and other slots, and
 * leaves out what is empty: comments, a fragment for each `v-if`, and texts that are the end
 * of a `v-for` in production. In a component, `isStrict` does what Vue does there.
 */
function getSingle(block: any, isStrict: boolean): any {
  if (Array.isArray(block)) {
    if (isStrict) {
      const items = block.filter(item => !(item instanceof Comment))
      // Vue takes a single one only if there are comments next to it
      return items.length === 1 && block.length > 1 ? getSingle(items[0], isStrict) : items.length ? null : undefined
    }
    const items = block.map(item => getSingle(item, isStrict)).filter(item => item !== undefined)
    return items.length > 1 ? null : items[0]
  }
  if (isEmptyBlock(block))
    return
  if (block instanceof Node || isMade(block))
    return block
  if ('block' in block)
    return block.type?.isContent && getSingle(block.block, isStrict) === undefined ? undefined : block
  // The Virtual DOM passes them on in what it renders by itself
  if (block.vnode && !block.slotState)
    return
  if (isStrict && endsRoot(block))
    return null
  return getSingle(block.nodes, isStrict)
}

/** A component that Vue does not pass the attributes of the one above on to. */
interface Link {
  node: any
  above: any
  /** `node` and those below it that Vue passes them on to. */
  parts: any[]
}

interface Path {
  links: Link[]
  /** The nodes that the attributes of the target are for, instead of those of a component. */
  own: Set<object>
  /** The root element, unless a component on the way keeps its attributes to itself. */
  el?: Element
  /** The last component on the way to `el`, whose attributes that has already. */
  last: any
  several: boolean
}

/**
 * Follows the roots down from the target. Vue passes attributes on to a component only while
 * it is created, that is when its parent is the one they come from. So one that was made
 * before it got here, such as the default node that a render function gets, has none.
 *
 * With a slot of the Virtual DOM, the first component in it is not to be seen from here, only
 * what it renders. That has its attributes from Vue already.
 */
function getPath(owner: any, isInteropSlot: boolean): Path {
  const links: Link[] = []
  const own = new Set<object>()
  let last = owner
  let isOwn = true
  let node = getSingle(owner.block, false)
  while (node && !(node instanceof Node)) {
    const isInstance = 'block' in node
    if (isOwn)
      own.add(node)
    if (!isInstance || isApart(node) || (node.parent !== last && !(isInteropSlot && last === owner)))
      links.push({ node, above: last, parts: [] })
    links[links.length - 1]?.parts.push(node)
    last = node
    // Does with them what it wants. The Virtual DOM passes them on by itself.
    if (!isInstance || node.type?.inheritAttrs === false)
      return { links, own, last, several: false }
    isOwn &&= !!node.type?.isContent
    node = getSingle(node.block, !isOwn)
  }
  return { links, own, last, el: node instanceof Element ? node : undefined, several: node === null }
}

/** Without declared props, a function passes only class, style and listeners on. */
function isLimited(type: any) {
  return typeof type === 'function' && !type.props
}

const isListener = (key: string): boolean => /^on[^a-z]/.test(key)
const getNames = (options: any): string[] => Array.isArray(options) ? options : Object.keys(options ?? {})

/** What Vue passes on of `attrs` to the root of a component. */
function filterAttrs(attrs: Record<string, any>, type: any, isDeclared?: (key: string) => boolean) {
  const props = new Set(getNames(type.props))
  return Object.fromEntries(Object.entries(attrs).filter(([key]) => {
    if (isLimited(type) && key !== 'class' && key !== 'style' && !isListener(key))
      return false
    // For `v-model` of a prop that it has
    return !(key.startsWith('onUpdate:') && props.has(key.slice(9))) && !isDeclared?.(key)
  }))
}

function getFallthrough({ type, attrs }: any) {
  return filterAttrs(attrs, type)
}

/** What will be in `getFallthrough` of a component that has just been given `props`. */
function passOn(props: Record<string, any>, { type }: any) {
  const declared = new Set(getNames(type.props).map(name => camelize(name)))
  const listeners = new Set<string>(getNames(type.emits).map(name => toHandlerKey(camelize(name))))
  return filterAttrs(props, type, (key) => {
    const name = camelize(key)
    return declared.has(name) || (isListener(key) && listeners.has(name.replace(/Once$/, '')))
  })
}

/**
 * Applies attributes to the element that a component returns, as Vue does. They replace the
 * ones that it has from the component, so these have to be among them. Returns the scope of it.
 */
function applyAttrs(el: Element, component: any, getAttrs: () => Record<string, any>) {
  const helper = isLimited(component.type) ? () => el : { __vapor: true, props: [], setup: () => el }
  const scope = effectScope(true)
  // The target may be the current one, which would pass all of its attributes on to the helper
  const prev = setCurrentInstance(component, scope)
  try {
    createComponent(helper, {
      $: [() => component.hasFallthrough ? mergeProps(component.attrs, getAttrs()) : getAttrs()],
    })
  }
  finally {
    restoreCurrentInstance(prev)
  }
  return scope
}

/** Only the Virtual DOM can do without the component. */
export function useSlotTarget() {}

/** `SlotTarget` for Vapor, where the child cannot be cloned. */
export default {
  __vapor: true,
  name: 'SlotTarget',
  inheritAttrs: false,
  props: ['bind', 'onRoot'],
  setup(props: SlotTargetProps, { attrs }: { attrs: Record<string, any> }) {
    // One source, as Vue looks every key up in each of them
    const childProps = computed(() => {
      const bind = props.bind ?? {}
      return Object.keys(attrs).length ? mergeProps(bind, attrs) : bind
    })
    let isInteropSlot = false
    const instance = createComponent(Fallthrough, { $: [() => childProps.value] }, {
      default: () => {
        const slot = createSlot('default')
        isInteropSlot = bindInteropSlots(slot, () => childProps.value)
        return slot
      },
    })
    // Its content is rendered without the instance itself: a Transition around this
    // component would stop at it and not animate the child. Nothing mounts the
    // instance then, and only a mounted one runs its updated hooks and is unmounted.
    onMounted(() => instance.isMounted = true)
    const block: Block = instance.block

    const bound = new Map<object, { above: any, unbind: () => void }>()
    let boundEl: { el: Element, last: any, unbind: () => void } | undefined
    const bindMade = () => {
      const { links, own, el, last, several } = getPath(instance, isInteropSlot)
      keepPassed(instance, own)
      bound.forEach(({ above, unbind }, node) => {
        if (!links.some(link => link.node === node && link.above === above)) {
          bound.delete(node)
          unbind()
        }
      })

      if (process.env.NODE_ENV !== 'production' && several && links.length && !last.accessedAttrs && Object.keys(childProps.value).length)
        warningOnce(false, 'Attributes and listeners cannot be added to a component made with `createNode` that has several roots, or a slot or Teleport as its root. Pass them to the component itself.')

      let isNew = false
      // For the next one: what the last one has in the next tick, and what it could not be given
      let getLate: (() => Record<string, any>) | undefined
      let getLost: (() => Record<string, any>) | undefined
      for (const { node, above, parts } of links) {
        const late = getLate
        const lost = getLost
        getLate = getLost = undefined
        if (isPassed(instance, node) || bound.has(node))
          continue
        const getProps = () => {
          const props = above === instance ? childProps.value : getFallthrough(above)
          return lost ? mergeProps(props, lost()) : props
        }
        const unbind = addProps(node, getProps)
        getLate = () => parts.reduce(passOn, late ? mergeProps(getProps(), late()) : getProps())
        if (unbind)
          bound.set(node, { above, unbind })
        else
          getLost = () => parts.reduce(passOn, getProps())
        isNew = true
      }

      const isLost = !!(el && getLost)
      if (boundEl && !(isLost && boundEl.el === el && boundEl.last === last)) {
        boundEl.unbind()
        boundEl = undefined
      }
      if (!el || !isNew || boundEl || !getLate)
        return
      const scope = applyAttrs(el, last, getLost ?? getLate)
      if (isLost)
        boundEl = { el, last, unbind: () => scope.stop() }
      else
        // From here on Vue does it, as the components have the props now, but only in the next tick
        scope.stop()
    }
    bindMade()
    let isDisposed = false
    onPassed(instance, () => isDisposed || bindMade())
    onScopeDispose(() => {
      isDisposed = true
      bound.forEach(({ unbind }) => unbind())
      boundEl?.unbind()
      keepPassed(instance, new Set())
    })

    trackRoots(block, (...args) => {
      bindMade()
      props.onRoot?.(...args)
    }, instance)
    return block
  },
}
