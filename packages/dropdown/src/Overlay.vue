<script setup lang="ts">
import type { OverlayProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotRoot from '@v-c/util/dist/SlotRoot'
import { resolveToElement } from '@v-c/util/dist/vnode'
import { unref } from 'vue'

const props = withDefaults(defineProps<OverlayProps>(), {
  overlay: undefined,
  arrow: undefined,
})

const renderNode = useRenderNode()

/** What there is of the overlay: only the first one counts. */
const roots = new Map<PropertyKey, { root: any, exposed: any }>()

function onRoot(root: any, key: PropertyKey, exposed?: any) {
  if (root) {
    roots.set(key, { root, exposed })
  }
  else {
    roots.delete(key)
  }
}

/** A component by what it exposes, anything else by its element. */
function getNode() {
  const first = roots.values().next().value
  return first?.exposed ?? first?.root
}

function getNodeElement(): HTMLElement | null {
  return resolveToElement(getNode()) ?? resolveToElement(roots.values().next().value?.root)
}

// Stand in for the overlay node's ref (rc-dropdown forwards its ref to the
// overlay): prefer the node's own `focus` (e.g. Menu), otherwise use its DOM.
defineExpose({
  focus: (options?: FocusOptions) => {
    const node = getNode()
    if (typeof node?.focus === 'function') {
      node.focus(options)
    }
    else {
      getNodeElement()?.focus(options)
    }
  },
  querySelector: (selector: string) =>
    getNodeElement()?.querySelector(selector) ?? null,
  // The overlay node's own element (a Menu's root list when it is a Menu).
  getElement: (): Element | null => unref(getNode()?.list) ?? getNodeElement(),
})
</script>

<template>
  <div v-if="arrow" :class="`${prefixCls}-arrow`" />
  <SlotRoot :on-root="onRoot">
    <slot>
      <component :is="renderNode(overlay)" />
    </slot>
  </SlotRoot>
</template>
