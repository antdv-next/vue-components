<script setup lang="ts">
import type { RenderIconInfo, RenderIconType } from './interface'
import Overflow from '@v-c/overflow'
import { warning } from '@v-c/util'
import omit from '@v-c/util/dist/omit'
import { getCurrentInstance, mergeProps, toRaw, useAttrs } from 'vue'
import Icon from './Icon.vue'

// Since Menu event provide the `info.item` which point to the MenuItem node instance.
// This should be removed from doc & api in future.
defineOptions({ name: 'LegacyMenuItem', inheritAttrs: false })

const props = withDefaults(defineProps<{
  mergedIcon?: RenderIconType
  iconInfo: RenderIconInfo
  /** Gets the instance, which Vapor does not have. */
  setItem: (item: any) => void
}>(), {
  mergedIcon: undefined,
})

// For the slot of `OverflowItem`, which would track the reactive ones and queue one more job
// per item. It is always rendered again with this component: its `style` is a new object.
const rawProps = toRaw(props)

const attrs = useAttrs()
const OverflowItem = Overflow.Item

props.setItem(getCurrentInstance()?.proxy)

function getItemProps() {
  const { title, attribute, ...restProps } = attrs as Record<string, any>

  // Here the props are eventually passed to the DOM element.
  // React does not recognize non-standard attributes.
  // Therefore, remove the props that is not used here.
  // ref: https://github.com/ant-design/ant-design/issues/41395
  const passedProps = omit(restProps, [
    'eventKey',
    'popupClassName',
    'popupOffset',
    'onTitleClick',
  ])
  warning(!attribute, '`attribute` of Menu.Item is deprecated. Please pass attribute directly.')

  return mergeProps(attribute, { title: typeof title === 'string' ? title : undefined }, passedProps)
}
</script>

<template>
  <OverflowItem v-bind="getItemProps()">
    <slot />
    <Icon :props="rawProps.iconInfo" :icon="rawProps.mergedIcon" />
  </OverflowItem>
</template>
