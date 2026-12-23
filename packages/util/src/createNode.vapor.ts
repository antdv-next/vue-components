import type { ShallowRef } from 'vue'
// @ts-expect-error Some of these are only in Vue 3.6
import { computed, createComponent, currentInstance, mergeProps, queuePostFlushCb, shallowRef } from 'vue'

type GetProps = () => Record<string, any>

interface Made {
  getProps: GetProps
  /** All the props, while there are more than its own. */
  added: ShallowRef<{ readonly value: Record<string, any> } | undefined>
  /** Same as `added`, to be read without tracking it. */
  current?: object
}

const nodes = new WeakMap<object, Made>()

interface Passed {
  /** How to take the attributes from the nodes that got them. */
  removers: Map<object, () => void>
  /** Finds out which of the nodes are to keep them. */
  check?: () => void
}

/** For each `SlotTarget` */
const passed = new WeakMap<object, Passed>()

function getPassed(target: object) {
  let found = passed.get(target)
  if (!found)
    passed.set(target, found = { removers: new Map() })
  return found
}

/** `check` has to call `keepPassed`. It runs after nodes were made, even if the root is still the same. */
export function onPassed(target: object, check: () => void) {
  getPassed(target).check = check
}

function add(made: Made, getMore: GetProps) {
  const props = computed(() => mergeProps(made.getProps(), getMore()))
  made.current = props
  made.added.value = props
  return () => {
    if (made.current === props) {
      made.current = undefined
      made.added.value = undefined
    }
  }
}

/**
 * Adds props to a node from the outside, on top of its own, as if they had been there from
 * the start. Returns how to remove them, or nothing if `createNode` has not made the node.
 */
export function addProps(node: object, getMore: GetProps) {
  const made = nodes.get(node)
  return made && add(made, getMore)
}

/** Whether `createNode` made it. A component of the Virtual DOM is a fragment, not an instance. */
export function isMade(node: any) {
  return nodes.has(node)
}

/** Whether the node was made where its parent does not pass its own attributes on to it. */
export function isApart(node: any) {
  return nodes.has(node) && node.rawProps?.$?.length === 1
}

/** Whether `target` has given the node its attributes when it was made. */
export function isPassed(target: object, node: object) {
  return !!passed.get(target)?.removers.has(node)
}

/** Takes the attributes of `target` from the nodes that are not among `roots`. */
export function keepPassed(target: object, roots: Set<object>) {
  const removers = passed.get(target)?.removers
  removers?.forEach((remove, node) => {
    if (!roots.has(node)) {
      removers.delete(node)
      remove()
    }
  })
}

/**
 * Vue passes the attributes of a `SlotTarget` on to every node made in its slot, also to one
 * that is then put into another, and never takes them back. So this does it instead, at the
 * moment Vue asks for it: the node has to have them in its `setup`.
 */
function createInTarget(target: any, made: Made, create: () => any) {
  let remove: (() => void) | undefined
  Object.defineProperty(target, 'hasFallthrough', {
    configurable: true,
    enumerable: true,
    get() {
      remove ??= add(made, () => target.attrs)
      return false
    },
  })
  let node: any
  try {
    node = create()
  }
  finally {
    Object.defineProperty(target, 'hasFallthrough', { configurable: true, enumerable: true, writable: true, value: true })
  }
  if (remove) {
    const { removers, check } = getPassed(target)
    removers.set(node, remove)
    if (check)
      queuePostFlushCb(check)
  }
  return node
}

export default function createNode(component: any, getProps: GetProps = () => ({}), slots?: Record<string, (props: any) => any>): any {
  // Runs again only for what it reads itself. With each run, a function or an object in it is
  // a new one, which mounts custom content again.
  const own = computed(getProps)
  const made: Made = { getProps: () => own.value, added: shallowRef() }
  const props = { $: [() => made.added.value ? made.added.value.value : own.value] }
  const create = () => createComponent(component, props, slots)
  const isInTarget = currentInstance?.type.isSlotTarget && currentInstance.hasFallthrough
  const node = isInTarget ? createInTarget(currentInstance, made, create) : create()
  nodes.set(node, made)
  return node
}
