<script setup lang="ts">
import type { TabNodeProps } from '../interface'
import { isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import { isEmptyElement } from '@v-c/util/dist/props-util'
import { onMounted, shallowRef, toRaw, watch } from 'vue'
import useFreshNode from '../hooks/useFreshNode'
import { genDataNodeKey, getRemovable } from '../utils'

// `renderTabBar` can get this node for each tab, and may add attributes or listeners to it.
// So no prop may have the name of an attribute or a DOM event.
defineOptions({
  name: 'TabNode',
})

const props = defineProps<TabNodeProps>()

// The Virtual DOM renders again for every changed prop anyway. Tracking them as well would
// queue one more job per tab each time. In Vapor there is nothing raw, and this is `props`.
const rawProps = toRaw(props)

const renderNode = useRenderNode()
const freshNode = useFreshNode()

const btnRef = shallowRef<HTMLElement>()

function isRemovable() {
  const { closable, tab, editable } = rawProps
  return getRemovable(closable, tab.closeIcon, editable, tab.disabled)
}

function onInternalClick(e: MouseEvent | KeyboardEvent) {
  const { tab, handlers } = props
  if (tab.disabled) {
    return
  }
  handlers?.onClick(tab.key, e)
}

function onRemove(event: MouseEvent | KeyboardEvent) {
  event.preventDefault()
  event.stopPropagation()
  props.editable?.onEdit('remove', { key: props.tab.key, event })
}

function getClass() {
  const { prefixCls, className, classNames, tab, active, focus } = rawProps
  const tabPrefix = `${prefixCls}-tab`
  return [
    tabPrefix,
    className,
    classNames?.item,
    {
      [`${tabPrefix}-with-remove`]: isRemovable(),
      [`${tabPrefix}-active`]: active,
      [`${tabPrefix}-disabled`]: tab.disabled,
      [`${tabPrefix}-focus`]: focus,
    },
  ]
}

const getLabel = useStable(() => rawProps.tab.label)
const getIcon = useStable(() => rawProps.tab.icon)
const getRemoveIcon = useStable(() => {
  const { tab, editable } = rawProps
  if (isVueRenderable(tab.closeIcon))
    return tab.closeIcon
  return isVueRenderable(editable?.removeIcon) ? editable!.removeIcon : '×'
})

onMounted(() => {
  watch(() => props.focus, (focus) => {
    if (focus) {
      btnRef.value?.focus()
    }
  }, { immediate: true })
})
</script>

<template>
  <div
    :data-node-key="genDataNodeKey(rawProps.tab.key)"
    :class="getClass()"
    :style="{ ...rawProps.styles?.item, ...rawProps.gutterStyle }"
    @click="onInternalClick"
  >
    <div
      :id="rawProps.tab.id! && `${rawProps.tab.id}-tab-${rawProps.tab.key}`"
      ref="btnRef"
      role="tab"
      :aria-selected="rawProps.active"
      :class="`${rawProps.prefixCls}-tab-btn`"
      :aria-controls="rawProps.tab.id! && `${rawProps.tab.id}-panel-${rawProps.tab.key}`"
      :aria-disabled="rawProps.tab.disabled"
      :tabindex="rawProps.tab.disabled ? undefined : (rawProps.active ? 0 : -1)"
      @click.stop="onInternalClick"
      @keydown="handlers?.onKeyDown($event)"
      @mousedown="handlers?.onMouseDown(tab.key, $event)"
      @mouseup="handlers?.onMouseUp()"
      @focus="handlers?.onFocus(tab.key)"
      @blur="handlers?.onBlur(tab.key)"
    >
      <div
        v-if="rawProps.focus"
        aria-live="polite"
        style="width: 0; height: 0; position: absolute; overflow: hidden; opacity: 0;"
      >
        {{ `Tab ${rawProps.currentPosition} of ${rawProps.tabCount}` }}
      </div>
      <span v-if="isVueRenderable(getIcon())" :class="`${rawProps.prefixCls}-tab-icon`">
        <component :is="renderNode(freshNode(getIcon()))" />
      </span>
      <template v-if="isVueRenderable(getLabel())">
        <span v-if="typeof getLabel() === 'string' && !isEmptyElement(getIcon())">{{ getLabel() }}</span>
        <component :is="renderNode(freshNode(getLabel()))" v-else :key="(getLabel() as any).key ?? undefined" />
      </template>
    </div>
    <button
      v-if="isRemovable()"
      type="button"
      :aria-label="removeAriaLabel || 'remove'"
      :tabindex="rawProps.active ? 0 : -1"
      :class="[`${rawProps.prefixCls}-tab-remove`, rawProps.classNames?.remove]"
      :style="rawProps.styles?.remove"
      @click.stop="onRemove"
    >
      <component :is="renderNode(freshNode(getRemoveIcon()))" />
    </button>
  </div>
</template>
