<script setup lang="ts">
import type { ResizeObserverProps } from './interface'
import { warning } from '@v-c/util'
import findDOMNode, { isDOM } from '@v-c/util/dist/Dom/findDOMNode'
import SlotRoot from '@v-c/util/dist/SlotRoot'
import { createElementRef } from '@v-c/util/dist/vnode'
import { inject, onMounted, watch } from 'vue'
import { CollectionContext } from './context'
import { createResizeListener } from './useResizeObserver'
import { observe, unobserve } from './utils/observerUtil'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<ResizeObserverProps>(), { disabled: undefined })

const onCollectionResize = inject(CollectionContext, undefined)

interface Target {
  element: Element | null
  /** Keeps the last size, which outlives the element. */
  listener: (element: Element) => void
  /** Resolves the element of a component. */
  setComponent?: (instance: any) => void
}

/** By the key of the root. More than one is not expected, but observed as well. */
const targets = new Map<PropertyKey, Target>()
/** What the targets currently are, `props.disabled` may be ahead of it. */
let observing = !props.disabled

function setElement(target: Target, element: Element | null) {
  if (element === target.element)
    return
  if (target.element && observing)
    unobserve(target.element, target.listener)
  target.element = element
  if (element && observing)
    observe(element, target.listener)
}

function resolveElement(instance: any): any {
  const wrapper = [instance?.elementEl, instance?.__$el].find(el => el && typeof el === 'object')
  const dom: any = findDOMNode(wrapper ?? instance)
  // A component may render a placeholder in front of its element
  if (dom && (dom.nodeType === 3 || dom.nodeType === 8) && dom.nextElementSibling)
    return dom.nextElementSibling
  return dom
}

function onRoot(root: any, key: PropertyKey) {
  let target = targets.get(key)
  if (!target) {
    if (!root)
      return
    targets.forEach((item, itemKey) => !item.element && targets.delete(itemKey))
    target = {
      element: null,
      listener: createResizeListener(
        (...args) => props.onResize?.(...args),
        (size, element) => onCollectionResize?.(size, element, props.data),
      ),
    }
    targets.set(key, target)
  }

  const current = target
  if (!current.setComponent && (!root || isDOM(root))) {
    setElement(current, root)
    return
  }
  current.setComponent ??= createElementRef(element => setElement(current, element), resolveElement)
  current.setComponent(root)
}

watch(() => !props.disabled, (enabled) => {
  observing = enabled
  const toggle = enabled ? observe : unobserve
  targets.forEach(({ element, listener }) => element && toggle(element, listener))
}, { flush: 'post' })

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    warning(
      targets.size < 2,
      'Find more than one child node with `children` in ResizeObserver. Please use ResizeObserver.Collection instead.',
    )
    warning(targets.size > 0, '`children` of ResizeObserver is empty. Nothing is in observe.')
  })
}
</script>

<template>
  <SlotRoot :on-root="onRoot">
    <slot />
  </SlotRoot>
</template>
