<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { MoreProps, OperationNodeProps } from '../interface'
import DropDown from '@v-c/dropdown'
import { clsx } from '@v-c/util'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useStable from '@v-c/util/dist/hooks/useStable'
import KeyCode from '@v-c/util/dist/KeyCode'
import omit from '@v-c/util/dist/omit'
import { computed, shallowRef, watch } from 'vue'
import useFreshNode from '../hooks/useFreshNode'
import AddButton from './AddButton.vue'
import MoreMenu from './MoreMenu.vue'

const props = withDefaults(defineProps<OperationNodeProps>(), {
  more: () => ({}) as MoreProps,
})

const renderNode = useRenderNode()
const freshNode = useFreshNode()

const open = shallowRef(false)
const selectedKey = shallowRef<string | null>(null)
const operationNodeRef = shallowRef<HTMLDivElement>()

const popupId = computed(() => `${props.id}-more-popup`)
const dropdownPrefix = computed(() => `${props.prefixCls}-dropdown`)
const selectedItemId = computed(() => selectedKey.value !== null ? `${popupId.value}-${selectedKey.value}` : null)

function onRemoveTab(event: MouseEvent | KeyboardEvent, key: string) {
  event.preventDefault()
  event.stopPropagation()

  props.editable?.onEdit('remove', { key, event })
}

function onSelectTab(key: string, event: MouseEvent | KeyboardEvent) {
  props.onTabClick?.(key, event)
  open.value = false
}

function onClose() {
  open.value = false
}

function getMenuNode() {
  return createNode(MoreMenu, () => ({
    prefixCls: dropdownPrefix.value,
    popupId: popupId.value,
    tabsId: props.id,
    tabs: props.tabs,
    selectedKey: selectedKey.value,
    selectedItemId: selectedItemId.value,
    editable: props.editable,
    locale: props.locale,
    removeAriaLabel: props.removeAriaLabel,
    classNames: props.classNames,
    styles: props.styles,
    onSelectTab,
    onRemoveTab,
  }))
}

const getIcon = useStable(() => props.more?.icon || 'More')

// On its own, as the result is made again when anything changes that is read for it
const popupRender = computed(() => props.more?.popupRender)

// `popupRender` lets consumers wrap or replace the generated menu (e.g. to add a
// header or footer) while still receiving the overflowed tabs and a close handle.
function renderOverlay() {
  if (!popupRender.value) {
    return getMenuNode()
  }
  return popupRender.value(getMenuNode(), {
    get restTabs() {
      return props.tabs
    },
    onClose,
  })
}

const dropdownProps = computed(() => omit(props.more ?? {}, ['icon', 'popupRender', 'onOpenChange']))

function onOpenChange(nextOpen: boolean) {
  // Several listeners that were merged are an array
  ;[props.more?.onOpenChange].flat().forEach(listener => listener?.(nextOpen))
  open.value = nextOpen
}

const moreStyle = computed(() => {
  const style: CSSProperties = {
    marginInlineStart: props.tabBarGutter ? `${props.tabBarGutter}px` : '0px',
  }
  if (!props.tabs.length) {
    style.visibility = 'hidden'
    style.order = 1
  }

  return style
})

function selectOffset(offset: -1 | 1) {
  const enabledTabs = props.tabs.filter(tab => !tab.disabled)
  let selectedIndex = enabledTabs.findIndex(tab => tab.key === selectedKey.value) || 0
  const len = enabledTabs.length

  for (let i = 0; i < len; i += 1) {
    selectedIndex = (selectedIndex + offset + len) % len
    const tab = enabledTabs[selectedIndex]
    if (!tab.disabled) {
      selectedKey.value = tab.key
      return
    }
  }
}

function onKeyDown(e: KeyboardEvent) {
  const { which } = e

  if (!open.value) {
    if ([KeyCode.DOWN, KeyCode.SPACE, KeyCode.ENTER].includes(which)) {
      open.value = true
      e.preventDefault()
    }
    return
  }

  switch (which) {
    case KeyCode.UP:
      selectOffset(-1)
      e.preventDefault()
      break
    case KeyCode.DOWN:
      selectOffset(1)
      e.preventDefault()
      break
    case KeyCode.ESC:
      open.value = false

      break
    case KeyCode.SPACE:
    case KeyCode.ENTER:
      if (selectedKey.value !== null) {
        props.onTabClick?.(selectedKey.value, e)
      }
      break
  }
}

watch(open, (visible) => {
  if (!visible) {
    selectedKey.value = null
  }
})

watch([selectedItemId, selectedKey], () => {
  if (selectedItemId.value) {
    const ele = document.getElementById(selectedItemId.value)
    if (ele?.scrollIntoView) {
      ele.scrollIntoView(false)
    }
  }
})

defineExpose({
  operationNodeRef,
})
</script>

<template>
  <div ref="operationNodeRef" :class="[`${prefixCls}-nav-operations`, className]" :style="style">
    <DropDown
      v-if="!mobile"
      :prefix-cls="dropdownPrefix"
      :overlay="renderOverlay"
      :open="tabs.length ? open : false"
      :overlay-class-name="clsx(popupClassName, rtl && `${dropdownPrefix}-rtl`)"
      :overlay-style="popupStyle"
      :mouse-enter-delay="0.1"
      :mouse-leave-delay="0.1"
      :get-popup-container="getPopupContainer"
      v-bind="dropdownProps"
      :on-open-change="onOpenChange"
    >
      <button
        :id="`${id}-more`"
        type="button"
        :class="`${prefixCls}-nav-more`"
        :style="moreStyle"
        aria-haspopup="listbox"
        :aria-controls="popupId"
        :aria-expanded="open"
        @keydown="onKeyDown"
      >
        <component :is="renderNode(freshNode(getIcon()))" />
      </button>
    </DropDown>
    <AddButton :prefix-cls="prefixCls" :locale="locale" :editable="editable" />
  </div>
</template>
