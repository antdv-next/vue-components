<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { BaseOptionType, FlattenOptionData, RawValueType } from './interface'
import { clsx, isVueRenderable } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import List from '@v-c/virtual-list'
import { computed, shallowRef, watch } from 'vue'
import useBaseProps from './hooks/useBaseProps'
import { useSelectContext } from './SelectContext'
import TransBtn from './TransBtn.vue'
import { getNextActiveIndex } from './utils/keyUtil'
import { cloneLabel } from './utils/labelUtil'
import { isPlatformMac } from './utils/platformUtil'
import { isValidCount } from './utils/valueUtil'

export interface ScrollConfig {
  index?: number
  key?: string | number
  align?: 'top' | 'bottom' | 'auto'
  offset?: number
}

type OptionItem = FlattenOptionData<BaseOptionType>

/**
 * Using virtual list of option display.
 * Will fallback to dom if use customize render.
 */
defineOptions({ name: 'OptionList', inheritAttrs: false })

function isTitleType(content: any): content is string | number {
  return typeof content === 'string' || typeof content === 'number'
}

const baseProps = useBaseProps()
const context = useSelectContext()
const renderNode = useRenderNode()
const emptyNode = null

const itemPrefixCls = computed(() => `${baseProps.value?.prefixCls}-item`)

// Memoized flatten options (only update when open or options change)
// Align with rc-select: only update when open is true and not locked.
// This prevents the dropdown from flashing full options when searchValue is
// cleared synchronously on select (before the close animation finishes).
// See https://github.com/react-component/select/blob/master/src/OptionList.tsx
let cachedFlattenOptions: OptionItem[] = context.value?.flattenOptions || []

const memoFlattenOptions = computed(() => {
  const flattenOptions = context.value?.flattenOptions || []
  // Only update cache when open && !lock, keep previous options during closing
  if (baseProps.value?.open && !baseProps.value.lockOptions) {
    cachedFlattenOptions = flattenOptions
  }
  return cachedFlattenOptions
})

// =========================== List ===========================
const listRef = shallowRef<any>(null)

const overMaxCount = computed<boolean>(() => {
  const { maxCount, rawValues } = context.value || {}
  return !!(baseProps.value?.multiple && isValidCount(maxCount!) && rawValues && rawValues.size >= maxCount!)
})

function onListMouseDown(event: MouseEvent) {
  event.preventDefault()
}

function scrollIntoView(args: number | ScrollConfig) {
  listRef.value?.scrollTo(typeof args === 'number' ? { index: args } : args)
}

// https://github.com/ant-design/ant-design/issues/34975
function isSelected(value: RawValueType): boolean {
  if (baseProps.value?.mode === 'combobox') {
    return false
  }
  return context.value?.rawValues?.has(value) || false
}

// ========================== Active ==========================
function getEnabledActiveIndex(index: number, offset: number = 1): number {
  const len = memoFlattenOptions.value.length

  for (let i = 0; i < len; i += 1) {
    const current = (index + i * offset + len) % len

    const { group, data } = memoFlattenOptions.value[current] || {}

    if (!group && !data?.disabled && (isSelected(data?.value) || !overMaxCount.value)) {
      return current
    }
  }

  return -1
}

const activeIndex = shallowRef(-1)

function setActive(index: number, fromKeyboard = false) {
  activeIndex.value = index

  const info = { source: fromKeyboard ? ('keyboard' as const) : ('mouse' as const) }

  // Trigger active event
  const flattenItem = memoFlattenOptions.value[index]
  if (!flattenItem) {
    context.value?.onActiveValue?.(null as any, -1, info)
    return
  }
  context.value?.onActiveValue?.(flattenItem.value!, index, info)
}

function getActiveIndexByRawValue(): number {
  const rawValues = context.value?.rawValues
  if (baseProps.value?.multiple || rawValues?.size !== 1) {
    return -1
  }

  const value: RawValueType = Array.from(rawValues)[0]
  const searchValue = baseProps.value?.searchValue

  return memoFlattenOptions.value.findIndex(({ data }) =>
    searchValue ? String(data?.value).startsWith(searchValue) : data?.value === value,
  )
}

// Auto active first item when list length or searchValue changed
watch(
  [() => memoFlattenOptions.value.length, () => baseProps.value?.searchValue],
  () => {
    const defaultFirst = context.value?.defaultActiveFirstOption !== false
    const activeIndexByRawValue = getActiveIndexByRawValue()
    setActive(activeIndexByRawValue !== -1 ? activeIndexByRawValue : defaultFirst ? getEnabledActiveIndex(0) : -1)
  },
  { immediate: true },
)

// https://github.com/ant-design/ant-design/issues/48036
function isAriaSelected(value: RawValueType): boolean {
  if (baseProps.value?.mode === 'combobox') {
    return String(value).toLowerCase() === (baseProps.value?.searchValue || '').toLowerCase()
  }
  return context.value?.rawValues?.has(value) || false
}

// Auto scroll to item position in single mode
watch(
  [
    () => baseProps.value?.open,
    () => baseProps.value?.searchValue,
    () => memoFlattenOptions.value.length,
  ],
  (_, __, onCleanup) => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const rawValues = context.value?.rawValues
    if (!baseProps.value?.multiple && baseProps.value?.open && rawValues?.size === 1) {
      // Scroll to the option closest to the searchValue if searching.
      const index = getActiveIndexByRawValue()

      if (index !== -1) {
        setActive(index)
        timeoutId = setTimeout(() => {
          scrollIntoView(index)
        })
      }
    }

    // Force trigger scrollbar visible when open
    if (baseProps.value?.open) {
      listRef.value?.scrollTo(undefined as any)
    }

    onCleanup(() => {
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
    })
  },
  { immediate: true, flush: 'post' },
)

// ========================== Values ==========================
function onSelectValue(value?: RawValueType) {
  if (value !== undefined) {
    context.value?.onSelect?.(value, { selected: !context.value?.rawValues?.has(value) })
  }

  // Single mode should always close by select
  if (!baseProps.value?.multiple) {
    baseProps.value?.toggleOpen?.(false)
  }
}

// ========================= Keyboard =========================
function onKeyDown(event: KeyboardEvent) {
  const { which, ctrlKey } = event
  switch (which) {
    // >>> Arrow keys & ctrl + n/p on Mac
    case KeyCode.N:
    case KeyCode.P:
    case KeyCode.UP:
    case KeyCode.DOWN: {
      let offset = 0
      if (which === KeyCode.UP) {
        offset = -1
      }
      else if (which === KeyCode.DOWN) {
        offset = 1
      }
      else if (isPlatformMac() && ctrlKey) {
        if (which === KeyCode.N) {
          offset = 1
        }
        else if (which === KeyCode.P) {
          offset = -1
        }
      }

      if (offset !== 0) {
        const nextActiveIndex = getEnabledActiveIndex(
          getNextActiveIndex(activeIndex.value, offset),
          offset,
        )
        scrollIntoView(nextActiveIndex)
        setActive(nextActiveIndex, true)
      }

      break
    }

    // >>> Select (Tab / Enter)
    case KeyCode.TAB:
    case KeyCode.ENTER: {
      // value
      const item = memoFlattenOptions.value[activeIndex.value]
      if (!item || item.data.disabled) {
        onSelectValue(undefined)
        return
      }

      if (!overMaxCount.value || context.value?.rawValues?.has(item.value!)) {
        onSelectValue(item.value)
      }
      else {
        onSelectValue(undefined)
      }

      if (baseProps.value?.open) {
        event.preventDefault()
      }

      break
    }

    // >>> Close
    case KeyCode.ESC: {
      baseProps.value?.toggleOpen?.(false)
      if (baseProps.value?.open) {
        event.stopPropagation()
      }
    }
  }
}

function onKeyUp() {}

// `positions`: skip group headers to match native <select> announcements with <optgroup>
// `groups`: owning group header of each option, so lookups stay O(1) while rendering
const optionPositionInfo = computed(() => {
  let count = 0
  let group: OptionItem | null = null

  const positions: number[] = []
  const groups: (OptionItem | null)[] = []

  memoFlattenOptions.value.forEach((item) => {
    if (item.group) {
      group = item
      positions.push(count)
      groups.push(null)
    }
    else {
      positions.push((count += 1))
      groups.push(item.groupOption ? group : null)
    }
  })

  return [positions, groups] as const
})

// Expose methods
defineExpose({
  onKeyDown,
  onKeyUp,
  scrollTo: (index: number | ScrollConfig) => {
    scrollIntoView(index)
  },
})

// ========================== Render ==========================
const omitFieldNameList = computed<any[]>(() => Object.values(context.value?.fieldNames || {}))

function getItemAriaProps(item: OptionItem, index: number) {
  return {
    role: item.group ? 'presentation' : 'option',
    id: `${baseProps.value?.id}_list_${index}`,
  }
}

function getGroupTitle({ data, label }: OptionItem) {
  return data.title ?? (isTitleType(label) ? String(label) : undefined)
}

// >>> Accessibility: the options around the active one, which are always there
// Nest options inside `role="group"` wrappers
const hiddenSegments = computed(() => {
  const segments: { group: OptionItem | null, indexes: number[] }[] = []
  const [, itemGroups] = optionPositionInfo.value

  ;[activeIndex.value - 1, activeIndex.value, activeIndex.value + 1].forEach((index) => {
    const item = memoFlattenOptions.value[index]
    if (!item || item.group) {
      return
    }

    const groupItem = itemGroups[index]
    const lastSegment = segments[segments.length - 1]

    if (lastSegment && lastSegment.group === groupItem) {
      lastSegment.indexes.push(index)
    }
    else {
      segments.push({ group: groupItem, indexes: [index] })
    }
  })

  return segments
})

function getHiddenValue(index: number) {
  return memoFlattenOptions.value[index]?.data?.value
}

function getHiddenItemProps(index: number): Record<string, any> {
  const item = memoFlattenOptions.value[index]
  const [optionPositions] = optionPositionInfo.value
  // Vapor may ask for one that is about to be removed
  if (!item) {
    return {}
  }
  const itemData = item.data || {}
  return {
    'aria-label': isTitleType(item.label) ? String(item.label) : undefined,
    'aria-setsize': optionPositions[optionPositions.length - 1] ?? 0,
    'aria-posinset': optionPositions[index],
    ...pickAttrs(itemData, true),
    ...getItemAriaProps(item, index),
    'aria-selected': isAriaSelected(itemData.value),
    'aria-disabled': itemData.disabled,
  }
}

// >>> Option
function isOptionDisabled({ data, value }: OptionItem) {
  return data.disabled || (!isSelected(value!) && overMaxCount.value)
}

function getOptionAttrs(item: OptionItem, index: number): Record<string, any> {
  const { disabled, title, children, style, className, ...otherProps } = item.data
  const omitKeys = omitFieldNameList.value
  const passedProps: Record<string, any> = {}
  Object.keys(otherProps).forEach((key) => {
    if (!omitKeys.includes(key)) {
      passedProps[key] = otherProps[key]
    }
  })

  return context.value?.virtual
    ? pickAttrs(passedProps)
    : { ...pickAttrs(passedProps), ...getItemAriaProps(item, index) }
}

function getOptionClass(item: OptionItem, index: number) {
  const optionPrefixCls = `${itemPrefixCls.value}-option`
  const disabled = isOptionDisabled(item)
  return clsx(
    itemPrefixCls.value,
    optionPrefixCls,
    item.data.className,
    context.value?.classNames?.popup?.listItem,
    {
      [`${optionPrefixCls}-grouped`]: item.groupOption,
      [`${optionPrefixCls}-active`]: activeIndex.value === index && !disabled,
      [`${optionPrefixCls}-disabled`]: disabled,
      [`${optionPrefixCls}-selected`]: isSelected(item.value!),
    },
  )
}

// https://github.com/ant-design/ant-design/issues/34145
function getOptionContent({ label, value }: OptionItem): any {
  return isVueRenderable(label) ? label : value
}

function getOptionTitle(item: OptionItem) {
  const { title } = item.data
  if (title !== undefined) {
    return title
  }
  // https://github.com/ant-design/ant-design/issues/26717
  const content = getOptionContent(item)
  return isTitleType(content) ? content.toString() : undefined
}

function hasStateIcon(item: OptionItem) {
  const icon = context.value?.menuItemSelectedIcon
  return !isVueRenderable(icon) || typeof icon === 'function' || isSelected(item.value!)
}

/** Getters, as Vapor calls the function of the icon again for what it reads only. */
function getStateIconProps(item: OptionItem) {
  return typeof context.value?.menuItemSelectedIcon === 'function'
    ? {
        get value() { return item.value },
        get disabled() { return isOptionDisabled(item) },
        get isSelected() { return isSelected(item.value!) },
      }
    : undefined
}

function onOptionMouseMove(item: OptionItem, index: number) {
  if (activeIndex.value === index || isOptionDisabled(item)) {
    return
  }
  setActive(index)
}

function onOptionClick(item: OptionItem) {
  if (!isOptionDisabled(item)) {
    onSelectValue(item.value)
  }
}
</script>

<template>
  <div
    v-if="!memoFlattenOptions.length"
    role="listbox"
    :id="`${baseProps?.id}_list`"
    :class="`${itemPrefixCls}-empty`"
    @mousedown="onListMouseDown"
  >
    <component :is="renderNode(baseProps?.notFoundContent)" />
  </div>
  <template v-else>
    <div v-if="context?.virtual" role="listbox" :id="`${baseProps?.id}_list`" :style="{ height: 0, width: 0, overflow: 'hidden' }">
      <template v-for="({ group, indexes }, i) in hiddenSegments" :key="group ? `group-${group.key}` : i">
        <div v-if="group" role="group" :aria-label="getGroupTitle(group)">
          <div v-for="index in indexes" v-bind="getHiddenItemProps(index)" :key="index">
            {{ getHiddenValue(index) }}
          </div>
        </div>
        <template v-else>
          <div v-for="index in indexes" v-bind="getHiddenItemProps(index)" :key="index">
            {{ getHiddenValue(index) }}
          </div>
        </template>
      </template>
    </div>
    <component :is="emptyNode" v-else />
    <List
      ref="listRef"
      :prefix-cls="`${baseProps?.prefixCls}-dropdown-list`"
      item-key="key"
      :data="memoFlattenOptions"
      :height="context?.listHeight"
      :item-height="context?.listItemHeight"
      :full-height="false"
      :virtual="context?.virtual"
      :direction="context?.direction"
      :inner-props="context?.virtual ? undefined : { role: 'listbox', id: `${baseProps?.id}_list` }"
      :class="context?.classNames?.popup?.list"
      :style="context?.styles?.popup?.list"
      :on-scroll="baseProps?.onPopupScroll"
      @mousedown="onListMouseDown"
    >
      <template #default="{ item, index }">
        <div v-if="item.group" :class="clsx(itemPrefixCls, `${itemPrefixCls}-group`, item.data.className)" :title="getGroupTitle(item)">
          <component :is="renderNode(item.label !== undefined ? cloneLabel(item.label) : item.data.key)" />
        </div>
        <div
          v-else
          v-bind="getOptionAttrs(item, index)"
          :aria-selected="context?.virtual ? undefined : isAriaSelected(item.value)"
          :aria-disabled="isOptionDisabled(item)"
          :class="getOptionClass(item, index)"
          :title="getOptionTitle(item)"
          :style="({ ...context?.styles?.popup?.listItem, ...item.data.style } as CSSProperties)"
          @mousemove="onOptionMouseMove(item, index)"
          @click="onOptionClick(item)"
        >
          <div v-if="!context?.optionRender && isTitleType(getOptionContent(item))" :class="`${itemPrefixCls}-option-content`">
            {{ getOptionContent(item) }}
          </div>
          <div v-else :class="`${itemPrefixCls}-option-content`">
            <component
              :is="typeof context?.optionRender === 'function'
                ? renderNode(context.optionRender, item, { index })
                : renderNode(cloneLabel(getOptionContent(item)))"
            />
          </div>
          <TransBtn
            v-if="hasStateIcon(item)"
            :class-name="`${itemPrefixCls}-option-state`"
            :customize-icon="context?.menuItemSelectedIcon"
            :customize-icon-props="getStateIconProps(item)"
            :default-icon="isSelected(item.value) ? '✓' : undefined"
          />
          <component :is="emptyNode" v-else />
        </div>
      </template>
    </List>
  </template>
</template>
