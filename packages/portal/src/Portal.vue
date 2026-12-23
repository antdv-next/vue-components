<script setup lang="ts">
import type { ContainerType, GetContainer, PortalProps } from './interface'
import { warning } from '@v-c/util'
import canUseDom from '@v-c/util/dist/Dom/canUseDom'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import SlotRoot, { useSlotRoots } from '@v-c/util/dist/SlotRoot'
import { computed, onMounted, shallowRef, watch } from 'vue'
import { useContextProvider } from './Context'
import useDom from './useDom'
import useEscKeyDown from './useEscKeyDown'
import useScrollLocker from './useScrollLocker'

defineOptions({ name: 'Portal', inheritAttrs: false })

const props = withDefaults(defineProps<PortalProps>(), {
  getContainer: undefined,
  open: undefined,
  autoDestroy: true,
  autoLock: undefined,
})

function getPortalContainer(getContainer?: GetContainer) {
  if (getContainer === false)
    return false

  if (!canUseDom() || !getContainer)
    return null

  if (typeof getContainer === 'string')
    return document.querySelector(getContainer)

  return getDOM(typeof getContainer === 'function' ? getContainer() : getContainer) as ContainerType
}

// ========================= Warning =========================
if (process.env.NODE_ENV !== 'production') {
  warning(
    canUseDom() || !props.open,
    `Portal only work in client side. Please call 'useEffect' to show Portal instead default render in SSR.`,
  )
}

// ====================== Should Render ======================
const shouldRender = shallowRef(props.open)
const mergedRender = computed(() => shouldRender.value || props.open)
const visible = computed(() => !!mergedRender.value && canUseDom())

watch(
  [() => props.open, () => props.autoDestroy],
  () => {
    if (props.autoDestroy || props.open)
      shouldRender.value = props.open
  },
)

// ======================== Container ========================
const innerContainer = shallowRef<ContainerType | false | null>(getPortalContainer(props.getContainer))

function updateContainer() {
  innerContainer.value = getPortalContainer(props.getContainer) ?? null
}

// It may be part of what is rendered along with the portal
onMounted(updateContainer)
watch(() => props.getContainer, updateContainer)

const [defaultContainer, queueCreate] = useDom(
  computed(() => !!(mergedRender.value && !innerContainer.value)),
  props.debug,
)

useContextProvider(queueCreate)

const mergedContainer = computed(() => innerContainer.value ?? defaultContainer)
/** Without the `false` for inline, which the template does not narrow. */
const teleportTo = computed(() => mergedContainer.value || undefined)

// ========================= Locker ==========================
useScrollLocker(
  computed(() => !!(props.autoLock
    && props.open
    && canUseDom()
    && (mergedContainer.value === defaultContainer
      || mergedContainer.value === document.body))),
)

// ========================= Esc Keydown ==========================
useEscKeyDown(computed(() => !!props.open), (...args) => {
  props.onEsc?.(...args)
})

// =========================== Ref ===========================
const roots = new Map<PropertyKey, any>()
/** The child, if there is only one. */
const elementEl = shallowRef()

function onRoot(root: any, key: PropertyKey) {
  if (root)
    roots.set(key, root)
  else
    roots.delete(key)
  elementEl.value = roots.size === 1 ? roots.values().next().value : null
}

const renderRoots = useSlotRoots(onRoot)

/** Instead of the comment of a `v-if`, which Test Utils prints. */
const emptyNode = null as any

defineExpose({
  elementEl,
})
</script>

<template>
  <slot v-if="visible && mergedContainer === false" />
  <Teleport v-else-if="visible && renderRoots" :to="teleportTo">
    <component :is="renderRoots($slots.default)" />
  </Teleport>
  <Teleport v-else-if="visible" :to="teleportTo">
    <SlotRoot :on-root="onRoot">
      <slot />
    </SlotRoot>
  </Teleport>
  <component :is="emptyNode" v-else />
</template>
