<script setup lang="ts">
import findDOMNode from '@v-c/util/dist/Dom/findDOMNode'
import SlotRoot, { useSlotRoots } from '@v-c/util/dist/SlotRoot'
import { createElementRef } from '@v-c/util/dist/vnode'
import { shallowRef, toRef } from 'vue'
import useMutateObserver from './useMutateObserver'

defineOptions({ name: 'VCMutateObserver', inheritAttrs: false })

const props = withDefaults(defineProps<{
  onMutate?: (mutations: MutationRecord[], observer: MutationObserver) => void
  options?: MutationObserverInit
}>(), {
  onMutate: () => {},
  options: undefined,
})

const slots = defineSlots<{ default?: () => any }>()

const target = shallowRef<Element[] | null>(null)

/** By the key of the root. More than one is not expected, but observed as well. */
const elements = new Map<PropertyKey, Element>()
const elementRefs = new Map<PropertyKey, (instance: any) => void>()

const callback: MutationCallback = (...args) => props.onMutate(...args)

function getDom(instance: any): any {
  const dom: any = findDOMNode(instance) || findDOMNode(instance?.nativeElement)

  if (dom && dom.nodeType === 3 && dom.nextElementSibling)
    return dom.nextElementSibling

  return dom
}

function setElement(key: PropertyKey, element: Element | null) {
  // To observe the same element again would lose the changes that were not reported yet
  if (element === (elements.get(key) ?? null))
    return
  if (element)
    elements.set(key, element)
  else
    elements.delete(key)
  target.value = [...elements.values()]
}

function onRoot(root: any, key: PropertyKey) {
  let setRoot = elementRefs.get(key)
  if (!setRoot)
    elementRefs.set(key, setRoot = createElementRef(element => setElement(key, element), getDom))
  setRoot(root)
  if (!root)
    elementRefs.delete(key)
}

const renderRoots = useSlotRoots(onRoot)
// A `v-if` would give the child a key of its own
let childKey: PropertyKey | undefined
function renderChild() {
  const child = renderRoots!(slots.default)
  childKey = child.key ?? undefined
  return child
}

useMutateObserver(target, callback, toRef(props, 'options'))

if (process.env.NODE_ENV !== 'production' && !slots.default)
  console.error('MutationObserver need children props')
</script>

<template>
  <SlotRoot v-if="!renderRoots && $slots.default" :on-root="onRoot">
    <slot />
  </SlotRoot>
  <component :is="renderChild()" v-else-if="$slots.default" :key="childKey" />
</template>
