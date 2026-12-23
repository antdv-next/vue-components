<script setup lang="ts">
import type { VueNode } from '@v-c/util/dist/type'
import type { PaginationProps } from './interface'
import type { PaginationItemProps } from './itemProps'
import { clsx } from '@v-c/util/dist/classnames'
import createNode from '@v-c/util/dist/createNode'
import useControlled from '@v-c/util/dist/hooks/useControlled'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { isVueRenderable } from '@v-c/util/dist/is'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import warning from '@v-c/util/dist/warning'
import { computed, ref, useAttrs, watch, watchEffect } from 'vue'
import isEnterOrSpaceKey from './isEnterOrSpaceKey'
import zhCN from './locale/zh_CN'
import Options from './Options.vue'
import Pager from './Pager.vue'
import SimpleGoButton from './SimpleGoButton.vue'
import usePaginationItem, { createIconNode } from './usePaginationItem'

defineOptions({ name: 'VCPagination', inheritAttrs: false })

// The other defaults are filled in below, as they also stand in for `null`
const props = withDefaults(defineProps<PaginationProps>(), {
  hideOnSinglePage: undefined,
  showSizeChanger: undefined,
  showLessItems: undefined,
  showPrevNextJumpers: undefined,
  showQuickJumper: undefined,
  showTitle: undefined,
  simple: undefined,
  disabled: undefined,
  prevIcon: undefined,
  nextIcon: undefined,
  jumpPrevIcon: undefined,
  jumpNextIcon: undefined,
})

function isInteger(v: number) {
  const value = Number(v)
  return (
    typeof value === 'number'
    && !Number.isNaN(value)
    && Number.isFinite(value)
    && Math.floor(value) === value
  )
}

function calculatePage(p: number | undefined, pageSize: number, total: number) {
  const _pageSize = typeof p === 'undefined' ? pageSize : p
  return Math.floor((total - 1) / _pageSize) + 1
}

const attrs = useAttrs()
const renderNode = useRenderNode()

const mergedPrefixCls = computed(() => props.prefixCls ?? 'vc-pagination')
const mergedLocale = computed(() => props.locale ?? zhCN)
const mergedTotal = computed(() => props.total ?? 0)
const mergedShowTitle = computed(() => props.showTitle ?? true)

const [pageSize, setPageSize] = useControlled<number>(() => props.pageSize, props.defaultPageSize ?? 10)

const allPages = computed(() =>
  calculatePage(undefined, pageSize.value!, mergedTotal.value),
)
const [innerCurrent, setCurrent] = useControlled<number>(() => props.current, props.defaultCurrent ?? 1)
const current = computed(() => Math.max(1, Math.min(innerCurrent.value ?? 1, allPages.value)))

const internalInputVal = ref(current.value)
watch(current, (value) => {
  internalInputVal.value = value
})

if (process.env.NODE_ENV !== 'production') {
  watchEffect(() => {
    const hasCurrent = props?.current !== undefined
    warning(
      hasCurrent ? !!props.onChange : true,
      'You provided a `current` prop to a Pagination component without an `onChange` handler. This will render a read-only component.',
    )
  })
}

function getValidValue(e: any): number {
  const inputValue = e.target.value
  let value: number
  if (inputValue === '') {
    value = inputValue
  }
  else if (Number.isNaN(Number(inputValue))) {
    value = internalInputVal.value
  }
  else if (inputValue >= allPages.value) {
    value = allPages.value
  }
  else {
    value = Number(inputValue)
  }
  return value
}

function isValid(page: number) {
  return (
    isInteger(page)
    && page !== current.value
    && isInteger(mergedTotal.value)
    && mergedTotal.value > 0
  )
}

const hasPrev = computed(() => current.value > 1)
const hasNext = computed(() => current.value < allPages.value)
const goButton = computed(
  () => props.showQuickJumper && (props.showQuickJumper as any).goButton,
)

const getPrevPage = () => current.value - 1 > 0 ? current.value - 1 : 0
const getNextPage = () => current.value + 1 < allPages.value ? current.value + 1 : allPages.value
const getJumpPrevPage = () => Math.max(1, current.value - (props.showLessItems ? 3 : 5))
const getJumpNextPage = () => Math.min(allPages.value, current.value + (props.showLessItems ? 3 : 5))

function handleChange(page: number | undefined) {
  if (typeof page !== 'undefined' && isValid(page) && !props.disabled) {
    let newPage = page
    if (page > allPages.value) {
      newPage = allPages.value
    }
    else if (page < 1) {
      newPage = 1
    }

    if (newPage !== internalInputVal.value) {
      internalInputVal.value = newPage
    }

    setCurrent(newPage)
    props.onChange?.(newPage, pageSize.value!)
  }
}

function prevHandle() {
  if (hasPrev.value)
    handleChange(current.value - 1)
}

function nextHandle() {
  if (hasNext.value)
    handleChange(current.value + 1)
}

function jumpPrevHandle() {
  handleChange(getJumpPrevPage())
}

function jumpNextHandle() {
  handleChange(getJumpNextPage())
}

function runIfEnterOrSpace(
  event: KeyboardEvent,
  callback?: (...args: any[]) => void,
  ...restParams: any[]
) {
  if (isEnterOrSpaceKey(event)) {
    // These are `li`s acting as buttons; Space would otherwise scroll.
    event.preventDefault()
    callback?.(...restParams)
  }
}

function runIfEnterPrev(event: KeyboardEvent) {
  runIfEnterOrSpace(event, prevHandle)
}

function runIfEnterNext(event: KeyboardEvent) {
  runIfEnterOrSpace(event, nextHandle)
}

function runIfEnterJumpPrev(event: KeyboardEvent) {
  runIfEnterOrSpace(event, jumpPrevHandle)
}

function runIfEnterJumpNext(event: KeyboardEvent) {
  runIfEnterOrSpace(event, jumpNextHandle)
}

function handleGoTO(event: Event) {
  if (
    event.type === 'click'
    || (event as KeyboardEvent).keyCode === KeyCode.ENTER
  ) {
    handleChange(internalInputVal.value)
  }
}

/**
 * prevent "up arrow" key reseting cursor position within textbox
 * @see https://stackoverflow.com/a/1081114
 */
function handleKeyDown(event: KeyboardEvent) {
  if (event.keyCode === KeyCode.UP || event.keyCode === KeyCode.DOWN) {
    event.preventDefault()
  }
}

function handleKeyUp(event: Event) {
  const value = getValidValue(event)
  if (value !== internalInputVal.value) {
    internalInputVal.value = value
  }

  switch ((event as KeyboardEvent).keyCode) {
    case KeyCode.ENTER:
      handleChange(value)
      break
    case KeyCode.UP:
      handleChange(value - 1)
      break
    case KeyCode.DOWN:
      handleChange(value + 1)
      break
    default:
      break
  }
}

function handleBlur(event: FocusEvent) {
  handleChange(getValidValue(event))
}

function changePageSize(size: number) {
  const prevCurrent = current.value
  // The page that keeps the first currently-visible record in view after the
  // resize — reported as `recommendPage` so callers can opt into following it.
  const preservedPage = Math.floor(((prevCurrent - 1) * pageSize.value!) / size) + 1
  const newCurrent = calculatePage(size, pageSize.value!, mergedTotal.value)
  const recommendPage = newCurrent === 0 ? 1 : Math.min(preservedPage, newCurrent)

  const nextCurrent
    = prevCurrent > newCurrent && newCurrent !== 0
      ? newCurrent
      : prevCurrent

  setPageSize(size)
  internalInputVal.value = nextCurrent
  props.onShowSizeChange?.(prevCurrent, size)
  setCurrent(nextCurrent)
  props.onChange?.(nextCurrent, size, { recommendPage })
}

// ===================== Prev & Next & Jumpers ======================
type JumpType = 'prev' | 'next' | 'jump-prev' | 'jump-next'

/** An item that is no page: one of the arrows or jumpers. */
function useIconItem(
  type: JumpType,
  getIcon: () => VueNode,
  getPage: () => number,
  getTitle: () => string | undefined,
  getItemProps: () => PaginationItemProps,
) {
  return usePaginationItem(getItemProps, () => {
    // `PaginationItem` merges the control semantics onto the rendered control.
    // `tabindex={-1}` keeps a single tab stop when `itemRender` wraps it.
    const icon = createIconNode(getIcon(), props, () => ({
      title: mergedShowTitle.value ? getTitle() : undefined,
      class: `${mergedPrefixCls.value}-item-link`,
    }), () => !!getItemProps().disabled)
    return props.itemRender ? props.itemRender(getPage(), type, icon) : icon
  })
}

function getArrowProps(type: 'prev' | 'next', disabled: boolean): PaginationItemProps {
  const prefixCls = mergedPrefixCls.value
  return {
    'onClick': type === 'prev' ? prevHandle : nextHandle,
    'tabIndex': disabled ? null : 0,
    'onKeyDown': type === 'prev' ? runIfEnterPrev : runIfEnterNext,
    'class': clsx(`${prefixCls}-${type}`, props.classNames?.item, {
      [`${prefixCls}-disabled`]: disabled,
    }),
    'style': props.styles?.item,
    'aria-disabled': disabled,
    disabled,
    'aria-label': mergedLocale.value[`${type}_page`],
  }
}

const [renderPrev, prevBind] = useIconItem(
  'prev',
  () => props.prevIcon,
  getPrevPage,
  () => mergedLocale.value.prev_page || 'prev page',
  () => getArrowProps('prev', !hasPrev.value || !allPages.value || !!props.disabled),
)

const [renderNext, nextBind] = useIconItem(
  'next',
  () => props.nextIcon,
  getNextPage,
  () => mergedLocale.value.next_page || 'next page',
  () => getArrowProps('next', !hasNext.value || !allPages.value || !!props.disabled),
)

const getPrevItemTitle = () => mergedLocale.value[props.showLessItems ? 'prev_3' : 'prev_5']
const getNextItemTitle = () => mergedLocale.value[props.showLessItems ? 'next_3' : 'next_5']

const [renderJumpPrev, jumpPrevBind] = useIconItem(
  'jump-prev',
  () => props.jumpPrevIcon,
  getJumpPrevPage,
  getPrevItemTitle,
  () => {
    const cls = `${mergedPrefixCls.value}-jump-prev`
    return {
      'onClick': jumpPrevHandle,
      'tabIndex': 0,
      'onKeyDown': runIfEnterJumpPrev,
      'class': clsx(cls, { [`${cls}-custom-icon`]: isVueRenderable(props.jumpPrevIcon) }),
      'disabled': props.disabled,
      'aria-label': getPrevItemTitle(),
    }
  },
)

const [renderJumpNext, jumpNextBind] = useIconItem(
  'jump-next',
  () => props.jumpNextIcon,
  getJumpNextPage,
  getNextItemTitle,
  () => {
    const cls = `${mergedPrefixCls.value}-jump-next`
    return {
      'onClick': jumpNextHandle,
      'tabIndex': 0,
      'onKeyDown': runIfEnterJumpNext,
      'class': clsx(cls, { [`${cls}-custom-icon`]: isVueRenderable(props.jumpNextIcon) }),
      'disabled': props.disabled,
      'aria-label': getNextItemTitle(),
    }
  },
)

// ============================= Normal =============================
interface PagerItem {
  key: string | number
  is: any
  props: Record<string, any>
}

/**
 * A single list, so that an item keeps its element, and the focus, when it moves. Not a
 * computed: in the Virtual DOM it holds the jumpers of this very render.
 */
function getPagerList(): PagerItem[] {
  const { showLessItems, itemRender, disabled } = props
  const prefixCls = mergedPrefixCls.value
  const itemClassName = props.classNames?.item
  const currentPage = current.value
  const pages = allPages.value

  const pagerProps = {
    rootPrefixCls: prefixCls,
    onClick: handleChange,
    onKeyPress: runIfEnterOrSpace,
    showTitle: mergedShowTitle.value,
    itemRender,
    pageLabel: mergedLocale.value.page,
    className: itemClassName,
    style: props.styles?.item,
    disabled,
  }
  const createPager = (page: number, rest?: Record<string, any>): PagerItem => ({
    key: page,
    is: Pager,
    props: { ...pagerProps, page, ...rest },
  })

  const pagerList: PagerItem[] = []
  const pageBufferSize = showLessItems ? 1 : 2
  if (pages <= 3 + pageBufferSize * 2) {
    if (!pages) {
      pagerList.push({
        ...createPager(1, { disabled: true, className: `${prefixCls}-item-disabled` }),
        key: 'noPager',
      })
    }

    for (let i = 1; i <= pages; i += 1) {
      pagerList.push(createPager(i, { active: currentPage === i }))
    }
    return pagerList
  }

  const showPrevNextJumpers = props.showPrevNextJumpers ?? true
  const jumpPrev = showPrevNextJumpers
    && currentPage - 1 >= pageBufferSize * 2
    && currentPage !== 1 + 2
    && renderJumpPrev()
  const jumpNext = showPrevNextJumpers
    && pages - currentPage >= pageBufferSize * 2
    && currentPage !== pages - 2
    && renderJumpNext()

  let left = Math.max(1, currentPage - pageBufferSize)
  let right = Math.min(currentPage + pageBufferSize, pages)

  if (currentPage - 1 <= pageBufferSize) {
    right = 1 + pageBufferSize * 2
  }
  if (pages - currentPage <= pageBufferSize) {
    left = pages - pageBufferSize * 2
  }

  if (!showLessItems && jumpPrev && right !== pages) {
    left += 1
  }
  if (!showLessItems && jumpNext && left !== 1) {
    right -= 1
  }

  if (left !== 1) {
    pagerList.push(createPager(1))
  }
  if (jumpPrev) {
    pagerList.push({ key: 'prev', is: jumpPrev, props: jumpPrevBind })
  }

  for (let i = left; i <= right; i += 1) {
    pagerList.push(createPager(i, {
      active: currentPage === i,
      className: clsx(
        jumpNext && i === right && `${prefixCls}-item-before-jump-next`,
        jumpPrev && i === left && `${prefixCls}-item-after-jump-prev`,
        itemClassName,
      ),
    }))
  }

  if (jumpNext) {
    pagerList.push({ key: 'next', is: jumpNext, props: jumpNextBind })
  }
  if (right !== pages) {
    pagerList.push(createPager(pages))
  }
  return pagerList
}

// ============================= Simple =============================
const isReadOnly = computed(() => {
  const { simple } = props
  return typeof simple === 'object' ? simple.readOnly : !simple
})

const getSimpleTitle = () => mergedShowTitle.value ? `${current.value}/${allPages.value}` : undefined

function renderSimpleGoButton() {
  return createNode(SimpleGoButton, () => {
    const title = getSimpleTitle()
    return {
      prefixCls: mergedPrefixCls.value,
      title: title && `${mergedLocale.value.jump_to}${title}`,
      disabled: props.disabled,
      confirmText: mergedLocale.value.jump_to_confirm,
      goButton: goButton.value,
      onGo: handleGoTO,
    }
  })
}

// ============================= Render =============================
function getTotalRange(): [number, number] {
  const total = mergedTotal.value
  const last = current.value * pageSize.value!
  return [
    total === 0 ? 0 : (current.value - 1) * pageSize.value! + 1,
    last > total ? total : last,
  ]
}

const rootCls = computed(() => {
  const { align, simple, disabled } = props
  const prefixCls = mergedPrefixCls.value
  return clsx(prefixCls, props.className, attrs.class as any, {
    [`${prefixCls}-start`]: align === 'start',
    [`${prefixCls}-center`]: align === 'center',
    [`${prefixCls}-end`]: align === 'end',
    [`${prefixCls}-simple`]: simple,
    [`${prefixCls}-disabled`]: disabled,
  })
})

const dataOrAriaAttributeProps = computed(() => {
  // Reading a key is what tracks `attrs`: the Virtual DOM does not track listing them
  void attrs.class
  return pickAttrs(attrs, { aria: true, data: true })
})
</script>

<template>
  <ul
    v-if="!(hideOnSinglePage && mergedTotal <= pageSize!)"
    :class="rootCls"
    :style="$attrs.style as any"
    :aria-disabled="disabled || undefined"
    v-bind="dataOrAriaAttributeProps"
  >
    <li v-if="showTotal" :class="`${mergedPrefixCls}-total-text`">
      <component :is="renderNode(showTotal, mergedTotal, getTotalRange())" />
    </li>
    <component :is="renderPrev()" v-bind="prevBind" />
    <li
      v-if="simple"
      :title="getSimpleTitle()"
      :class="clsx(`${mergedPrefixCls}-simple-pager`, classNames?.item)"
      :style="styles?.item"
    >
      <template v-if="isReadOnly">
        {{ internalInputVal }}
      </template><input
        v-else
        type="text"
        :aria-label="mergedLocale.jump_to"
        :value="internalInputVal"
        :disabled="disabled"
        size="3"
        @keydown="handleKeyDown"
        @keyup="handleKeyUp"
        @change="handleKeyUp"
        @blur="handleBlur"
      ><span :class="`${mergedPrefixCls}-slash`">/</span>{{ allPages }}
    </li>
    <template v-else>
      <component
        :is="item.is"
        v-for="item in getPagerList()"
        :key="item.key"
        v-bind="item.props"
      />
    </template>
    <component :is="renderNext()" v-bind="nextBind" />
    <Options
      :locale="mergedLocale"
      :root-prefix-cls="mergedPrefixCls"
      :disabled="disabled"
      :select-prefix-cls="selectPrefixCls ?? 'vc-select'"
      :change-size="changePageSize"
      :page-size-options="pageSizeOptions"
      :page-size="pageSize!"
      :quick-go="mergedTotal > pageSize! && showQuickJumper ? handleChange : undefined"
      :go-button="simple && goButton ? renderSimpleGoButton : goButton"
      :show-size-changer="showSizeChanger ?? mergedTotal > (totalBoundaryShowSizeChanger ?? 50)"
      :size-changer-render="sizeChangerRender"
    />
  </ul>
</template>
