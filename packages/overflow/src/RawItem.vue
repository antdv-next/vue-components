<script setup lang="ts">
import { classNames } from '@v-c/util'
import { computed, mergeProps, provide, useAttrs } from 'vue'
import { OverflowContextKey, useInjectOverflowContext } from './context'
import Item from './Item.vue'

defineOptions({ name: 'OverflowRawItem', inheritAttrs: false })

withDefaults(defineProps<{ component?: any }>(), { component: 'div' })

const attrs = useAttrs()
const context = useInjectOverflowContext()

// The context is for this item, not for what is in it. Without the provider component, in the
// slot of which the Virtual DOM would track what `Item` gets, and queue one more job per item.
provide(OverflowContextKey, computed(() => null))

// No `computed`: a menu has one per item, and both modes only call this again when it changes
function getItemProps(): any {
  const { className: contextClassName, ...restContext } = context!.value!
  const { class: classAttr, ...restAttrs } = attrs
  return mergeProps(restContext as any, restAttrs, { class: classNames(contextClassName, classAttr as any) })
}
</script>

<template>
  <Item v-if="context" v-bind="getItemProps()" :component="component">
    <slot />
  </Item>
  <component :is="component ?? 'div'" v-else v-bind="$attrs">
    <slot />
  </component>
</template>
