import type { CSSProperties } from 'vue'
import type { FlattenOptionData, RawValueType } from './interface'
import type { BaseOptionType } from './Select'
import { clsx, isVueRenderable } from '@v-c/util'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { cloneFreshVNode } from '@v-c/util/dist/vnode'
import List from '@v-c/virtual-list'
import { computed, defineComponent, shallowRef, watch } from 'vue'
import useBaseProps from './hooks/useBaseProps'
import { useSelectContext } from './SelectContext'
import TransBtn from './TransBtn'
import { getNextActiveIndex } from './utils/keyUtil'
import { isPlatformMac } from './utils/platformUtil'
import { isValidCount } from './utils/valueUtil'

export interface ScrollConfig {
  index?: number
  key?: string | number
  align?: 'top' | 'bottom' | 'auto'
  offset?: number
}

export interface RefOptionListProps {
  onKeyDown: (event: KeyboardEvent) => void
  onKeyUp: (event: KeyboardEvent) => void
  scrollTo?: (args: number | ScrollConfig) => void
}

function isTitleType(content: any): content is string | number {
  return typeof content === 'string' || typeof content === 'number'
}

/**
 * Using virtual list of option display.
 * Will fallback to dom if use customize render.
 */
const OptionList = defineComponent({
  name: 'OptionList',
  inheritAttrs: false,
  setup(_, { expose }) {
    const baseProps = useBaseProps()
    const context = useSelectContext()

    const itemPrefixCls = computed(() => `${baseProps.value?.prefixCls}-item`)

    // Memoized flatten options (only update when open or options change)
    // Align with rc-select: only update when open is true and not locked.
    // This prevents the dropdown from flashing full options when searchValue is
    // cleared synchronously on select (before the close animation finishes).
    // See https://github.com/react-component/select/blob/master/src/OptionList.tsx
    const cacheRef = shallowRef<{
      value: FlattenOptionData<BaseOptionType>[]
      condition: [boolean, boolean]
    }>({
      value: context.value?.flattenOptions || [],
      condition: [!!baseProps.value?.open, !!baseProps.value?.lockOptions],
    })

    const memoFlattenOptions = computed(() => {
      const nextCondition: [boolean, boolean] = [
        !!baseProps.value?.open,
        !!baseProps.value?.lockOptions,
      ]
      const nextValue = context.value?.flattenOptions || []
      const shouldUpdate = nextCondition[0] && !nextCondition[1]
      if (shouldUpdate) {
        // Only update cache when open && !lock, keep previous options during closing
        cacheRef.value = { value: nextValue, condition: nextCondition }
        return nextValue
      }
      return cacheRef.value.value
    })

    // =========================== List ===========================
    const listRef = shallowRef<any>(null)

    const overMaxCount = computed<boolean>(() => {
      const { maxCount, rawValues } = context.value || {}
      return !!(baseProps.value?.multiple && isValidCount(maxCount!) && rawValues && rawValues.size >= maxCount!)
    })

    const onListMouseDown = (event: MouseEvent) => {
      event.preventDefault()
    }

    const scrollIntoView = (args: number | ScrollConfig) => {
      listRef.value?.scrollTo(typeof args === 'number' ? { index: args } : args)
    }

    // https://github.com/ant-design/ant-design/issues/34975
    const isSelected = (value: RawValueType): boolean => {
      if (baseProps.value?.mode === 'combobox') {
        return false
      }
      return context.value?.rawValues?.has(value) || false
    }

    // ========================== Active ==========================
    const getEnabledActiveIndex = (index: number, offset: number = 1): number => {
      const len = memoFlattenOptions.value.length

      for (let i = 0; i < len; i += 1) {
        const current = (index + i * offset + len) % len

        const { group, data, value } = memoFlattenOptions.value[current] || {}

        if (!group && !data?.disabled && (!overMaxCount.value || isSelected(value!))) {
          return current
        }
      }

      return -1
    }

    const activeIndex = shallowRef(-1)

    const setActive = (index: number, fromKeyboard = false) => {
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

    const getActiveIndexByRawValue = (): number => {
      const rawValues = context.value?.rawValues
      if (baseProps.value?.multiple || rawValues?.size !== 1) {
        return -1
      }

      const value: RawValueType = Array.from(rawValues)[0]
      const searchValue = baseProps.value?.searchValue

      return memoFlattenOptions.value.findIndex(({ group, value: optionValue }) =>
        !group && (searchValue ? String(optionValue).startsWith(searchValue) : optionValue === value),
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
    const isAriaSelected = (value: RawValueType): boolean => {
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
    const onSelectValue = (value?: RawValueType) => {
      if (value !== undefined) {
        context.value?.onSelect?.(value, { selected: !context.value?.rawValues?.has(value) })
      }

      // Single mode should always close by select
      if (!baseProps.value?.multiple) {
        baseProps.value?.toggleOpen?.(false)
      }
    }

    // ========================= Keyboard =========================
    const onKeyDown = (event: KeyboardEvent) => {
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

    const onKeyUp = () => {}

    // `positions`: skip group headers to match native <select> announcements with <optgroup>
    // `groups`: owning group header of each option, so lookups stay O(1) while rendering
    const optionPositionInfo = computed(() => {
      let count = 0
      let group: FlattenOptionData<BaseOptionType> | null = null

      const positions: number[] = []
      const groups: (FlattenOptionData<BaseOptionType> | null)[] = []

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
    expose({
      onKeyDown,
      onKeyUp,
      scrollTo: (index: number | ScrollConfig) => {
        scrollIntoView(index)
      },
    })

    return () => {
      const {
        id,
        notFoundContent,
        onPopupScroll,
      } = baseProps.value || {}

      const {
        menuItemSelectedIcon,
        fieldNames,
        virtual,
        direction,
        listHeight,
        listItemHeight,
        optionRender,
        classNames: contextClassNames,
        styles: contextStyles,
      } = context.value || {}

      // ========================== Render ==========================
      const a11yProps = {
        'role': 'listbox',
        'aria-multiselectable': baseProps.value?.multiple || undefined,
        'id': `${id}_list`,
      }

      if (memoFlattenOptions.value.length === 0) {
        return (
          <div
            {...a11yProps}
            class={`${itemPrefixCls.value}-empty`}
            onMousedown={onListMouseDown}
          >
            {notFoundContent}
          </div>
        )
      }

      const omitFieldNameList = Object.keys(fieldNames || {}).map(
        key => (fieldNames as any)?.[key],
      )

      const getLabel = (item: FlattenOptionData<BaseOptionType>) => item.label

      function getItemAriaProps(item: FlattenOptionData<BaseOptionType>, index: number) {
        const { group } = item

        return {
          role: group ? 'presentation' : 'option',
          id: `${id}_list_${index}`,
        }
      }

      const [optionPositions, itemGroups] = optionPositionInfo.value

      const renderItem = (index: number) => {
        const item = memoFlattenOptions.value[index]
        if (!item) {
          return null
        }
        const itemData = item.data || {}
        const { value } = item
        const { disabled } = itemData
        const attrs = pickAttrs(itemData, true)
        const mergedLabel = getLabel(item)
        return (
          <div
            aria-label={isTitleType(mergedLabel) ? String(mergedLabel) : undefined}
            aria-setsize={optionPositions[optionPositions.length - 1] ?? 0}
            aria-posinset={optionPositions[index]}
            {...attrs}
            key={index}
            {...getItemAriaProps(item, index)}
            aria-selected={isAriaSelected(value!)}
            aria-disabled={disabled}
          >
            {value}
          </div>
        )
      }

      // Nest options inside `role="group"` wrappers
      const renderHiddenItems = () => {
        const segments: {
          group: FlattenOptionData<BaseOptionType> | null
          indexes: number[]
        }[] = []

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

        return segments.map(({ group, indexes }) => {
          if (!group) {
            return indexes.map(renderItem)
          }

          const groupLabel = getLabel(group)
          return (
            <div
              key={group.key}
              role="group"
              aria-label={group.data.title ?? (isTitleType(groupLabel) ? String(groupLabel) : undefined)}
            >
              {indexes.map(renderItem)}
            </div>
          )
        })
      }

      return (
        <>
          {virtual && (
            <div {...a11yProps} style={{ height: 0, width: 0, overflow: 'hidden' }}>
              {renderHiddenItems()}
            </div>
          )}
          <List
            prefixCls={`${baseProps.value?.prefixCls}-dropdown-list`}
            itemKey="key"
            ref={(el: any) => { listRef.value = el }}
            data={memoFlattenOptions.value}
            height={listHeight}
            itemHeight={listItemHeight}
            fullHeight={false}
            {...{ onMousedown: onListMouseDown }}
            onScroll={onPopupScroll as any}
            virtual={virtual}
            direction={direction}
            innerProps={virtual ? undefined : a11yProps}
            class={contextClassNames?.popup?.list}
            style={contextStyles?.popup?.list}
          >
            {{
              default: ({
                item,
                index: itemIndex,
              }: {
                item: FlattenOptionData<BaseOptionType>
                index: number
              }) => {
                const { group, groupOption, data, label, value } = item
                const { key } = data

                // Group
                if (group) {
                  const groupTitle = data.title ?? (isTitleType(label) ? label.toString() : undefined)

                  return (
                    <div
                      class={clsx(itemPrefixCls.value, `${itemPrefixCls.value}-group`, data.className)}
                      title={groupTitle}
                    >
                      {label !== undefined ? cloneFreshVNode(label) : key}
                    </div>
                  )
                }

                const { disabled, title, children, style, className, ...otherProps } = data
                const passedProps: Record<string, any> = {}
                Object.keys(otherProps).forEach((propKey) => {
                  if (!omitFieldNameList.includes(propKey)) {
                    passedProps[propKey] = otherProps[propKey]
                  }
                })

                // Option
                const selected = isSelected(value!)

                const mergedDisabled = disabled || (!selected && overMaxCount.value)

                const optionPrefixCls = `${itemPrefixCls.value}-option`

                const optionClassName = clsx(
                  itemPrefixCls.value,
                  optionPrefixCls,
                  className,
                  contextClassNames?.popup?.listItem,
                  {
                    [`${optionPrefixCls}-grouped`]: groupOption,
                    [`${optionPrefixCls}-active`]: activeIndex.value === itemIndex && !mergedDisabled,
                    [`${optionPrefixCls}-disabled`]: mergedDisabled,
                    [`${optionPrefixCls}-selected`]: selected,
                  },
                )

                const mergedLabel = getLabel(item)

                const iconVisible
                  = !isVueRenderable(menuItemSelectedIcon) || typeof menuItemSelectedIcon === 'function' || selected

                // https://github.com/ant-design/ant-design/issues/34145
                const content = isVueRenderable(mergedLabel) ? mergedLabel : value
                // https://github.com/ant-design/ant-design/issues/26717
                let optionTitle = isTitleType(content) ? content.toString() : undefined
                if (title !== undefined) {
                  optionTitle = title
                }

                return (
                  <div
                    {...pickAttrs(passedProps)}
                    {...(!virtual ? getItemAriaProps(item, itemIndex) : {})}
                    aria-selected={virtual ? undefined : isAriaSelected(value!)}
                    aria-disabled={mergedDisabled}
                    class={optionClassName}
                    title={optionTitle}
                    onMousemove={() => {
                      if (activeIndex.value === itemIndex || mergedDisabled) {
                        return
                      }
                      setActive(itemIndex)
                    }}
                    onClick={() => {
                      if (!mergedDisabled) {
                        onSelectValue(value)
                      }
                    }}
                    style={{ ...contextStyles?.popup?.listItem, ...style } as CSSProperties}
                  >
                    <div class={`${optionPrefixCls}-content`}>
                      {typeof optionRender === 'function'
                        ? optionRender(item, { index: itemIndex })
                        // Scrolling the virtual list removes the option and renders it again
                        : cloneFreshVNode(content)}
                    </div>
                    {iconVisible && (
                      <TransBtn
                        className={`${itemPrefixCls.value}-option-state`}
                        customizeIcon={menuItemSelectedIcon}
                        customizeIconProps={{
                          value,
                          disabled: mergedDisabled,
                          isSelected: selected,
                        }}
                      >
                        {selected ? '✓' : null}
                      </TransBtn>
                    )}
                  </div>
                )
              },
            }}
          </List>
        </>
      )
    }
  },
})

export default OptionList
