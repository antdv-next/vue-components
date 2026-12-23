<script setup lang="ts">
import type { MenuRef } from '@v-c/menu'
import type { DataDrivenOptionProps } from './interface'
import Menu, { Item as MenuItem } from '@v-c/menu'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import { useMentionsContext } from './MentionsContext'

export interface DropdownMenuProps {
  prefixCls?: string
  options: DataDrivenOptionProps[]
  opened: boolean
}

/**
 * We only use Menu to display the candidate.
 * The focus is controlled by textarea to make accessibility easy.
 */
defineOptions({ name: 'DropdownMenu', inheritAttrs: false })

const props = defineProps<DropdownMenuProps>()

const mentionsContext = useMentionsContext()
const renderNode = useRenderNode()
const menuRef = shallowRef<MenuRef>()

const activeIndex = computed(() => mentionsContext.activeIndex)
const activeOptionKey = computed(() => props.options[activeIndex.value]?.key)

let removeListListeners: VoidFunction | undefined
function bindListEvents(list?: HTMLUListElement | null) {
  if (removeListListeners) {
    removeListListeners()
    removeListListeners = undefined
  }
  if (!list) {
    return
  }
  const handleFocus = (event: FocusEvent) => {
    mentionsContext.onFocus(event)
  }
  const handleBlur = (event: FocusEvent) => {
    mentionsContext.onBlur(event)
  }
  const handleScroll = (event: Event) => {
    mentionsContext.onScroll(event as UIEvent)
  }

  list.addEventListener('focusin', handleFocus)
  list.addEventListener('focusout', handleBlur)
  list.addEventListener('scroll', handleScroll)

  removeListListeners = () => {
    list.removeEventListener('focusin', handleFocus)
    list.removeEventListener('focusout', handleBlur)
    list.removeEventListener('scroll', handleScroll)
  }
}

watch(
  () => menuRef.value?.list,
  (list) => {
    bindListEvents(list ? getDOM(list) as any : null)
  },
  {
    immediate: true,
    flush: 'post',
  },
)

watch(
  [activeIndex, activeOptionKey, () => props.opened],
  () => {
    if (!props.opened || activeIndex.value === -1) {
      return
    }
    nextTick(() => {
      const key = activeOptionKey.value
      if (!key) {
        return
      }
      const activeItem = menuRef.value?.findItem?.({ key })
      activeItem?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      })
    })
  },
)

onBeforeUnmount(() => {
  bindListEvents()
})

/**
 * The menu moves its active item by itself while it has the focus, and only follows
 * `activeKey` when that changes. So it is told where it is, to come back from there.
 */
const selectedKey = shallowRef<string>()

function onSelect({ key }: { key: string }) {
  selectedKey.value = key
  nextTick(() => {
    selectedKey.value = undefined
  })
  const option = props.options.find(({ key: optionKey }) => optionKey === key)
  if (option) {
    mentionsContext.selectOption(option)
  }
}

function onItemMouseEnter(option: DataDrivenOptionProps, index: number) {
  if (!option.disabled) {
    mentionsContext.setActiveIndex(index)
  }
}
</script>

<template>
  <Menu
    ref="menuRef"
    :prefix-cls="`${prefixCls}-menu`"
    :active-key="selectedKey ?? activeOptionKey"
    :on-select="onSelect"
  >
    <MenuItem
      v-for="(option, index) in options"
      :key="option.key"
      :event-key="option.key"
      :disabled="option.disabled"
      :class="option.class"
      :style="option.style"
      @mouseenter="onItemMouseEnter(option, index)"
    >
      <component :is="renderNode(option.label)" />
    </MenuItem>
    <MenuItem v-if="!options.length" key="notFound" disabled>
      <component :is="renderNode(mentionsContext.notFoundContent)" />
    </MenuItem>
  </Menu>
</template>
