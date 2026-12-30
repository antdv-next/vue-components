import type { VueNode } from '@v-c/util'
import type { Ref, VNode } from 'vue'
import type { PaginationProps } from './interface'
import { classNames, isVueRenderable } from '@v-c/util'
import useMergedState from '@v-c/util/dist/hooks/useMergedState'
import KeyCode from '@v-c/util/dist/KeyCode'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { getAttrStyleAndClass } from '@v-c/util/dist/props-util'
import { cloneElement } from '@v-c/util/dist/vnode'
import warning from '@v-c/util/dist/warning'
import {
  computed,
  defineComponent,
  h,
  ref,
  toRaw,
  toRef,
  watchEffect,
} from 'vue'
import isEnterOrSpaceKey from './isEnterOrSpaceKey'
import zhCN from './locale/zh_CN'
import Options from './Options.tsx'
import Pager from './Pager'
import PaginationItem from './PaginationItem'

function isInteger(v: number) {
  const value = Number(v)
  return (
    typeof value === 'number'
    && !Number.isNaN(value)
    && isFinite(value)
    && Math.floor(value) === value
  )
}
const defaultItemRender: PaginationProps['itemRender'] = (_page, _type, element) => element
function calculatePage(p: number | undefined, pageSize: number, total: number) {
  const _pageSize = typeof p === 'undefined' ? pageSize : p
  return Math.floor((total - 1) / _pageSize) + 1
}

const paginationDefaults = {
  prefixCls: 'vc-pagination',
  selectPrefixCls: 'vc-select',
  defaultCurrent: 1,
  total: 0,
  defaultPageSize: 10,
  showPrevNextJumpers: true,
  showTitle: true,
  locale: zhCN,
  totalBoundaryShowSizeChanger: 50,
} as const

const Pagination = defineComponent<PaginationProps>(
  (props, { attrs }) => {
    const paginationRef = ref<HTMLUListElement>()

    const mergedPrefixCls = computed(() => props.prefixCls ?? paginationDefaults.prefixCls)
    const mergedSelectPrefixCls = computed(
      () => props.selectPrefixCls ?? paginationDefaults.selectPrefixCls,
    )
    const mergedLocale = computed(() => props.locale ?? paginationDefaults.locale)
    const mergedTotal = computed(() => props.total ?? paginationDefaults.total)
    const mergedShowPrevNextJumpers = computed(
      () => props.showPrevNextJumpers ?? paginationDefaults.showPrevNextJumpers,
    )
    const mergedShowTitle = computed(
      () => props.showTitle ?? paginationDefaults.showTitle,
    )
    const mergedTotalBoundaryShowSizeChanger = computed(
      () =>
        props.totalBoundaryShowSizeChanger
        ?? paginationDefaults.totalBoundaryShowSizeChanger,
    )

    const pageSizeProp = toRef(props, 'pageSize')
    const [pageSize, setPageSize] = useMergedState(paginationDefaults.defaultPageSize, {
      value: pageSizeProp as Ref<number>,
      defaultValue: props.defaultPageSize ?? paginationDefaults.defaultPageSize,
    })

    const currentProp = toRef(props, 'current')
    const allPages = computed(() =>
      calculatePage(undefined, pageSize.value!, mergedTotal.value),
    )
    const [current, setCurrent] = useMergedState(paginationDefaults.defaultCurrent, {
      value: currentProp as Ref<number>,
      defaultValue: props.defaultCurrent ?? paginationDefaults.defaultCurrent,
      postState: (c: number | undefined) =>
        Math.max(
          1,
          Math.min(
            c ?? 1,
            calculatePage(undefined, pageSize.value!, mergedTotal.value),
          ),
        ),
    })

    const internalInputVal = ref(current.value)
    watchEffect(() => {
      internalInputVal.value = current.value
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
      const allPages = calculatePage(undefined, pageSize.value, mergedTotal.value)
      let value: number
      if (inputValue === '') {
        value = inputValue
      }
      else if (Number.isNaN(Number(inputValue))) {
        value = internalInputVal.value
      }
      else if (inputValue >= allPages) {
        value = allPages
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

    // `PaginationItem` merges the control semantics onto the rendered control.
    // `tabindex={-1}` keeps a single tab stop when `itemRender` wraps it.
    function getItemIcon(icon: VueNode, _label: string, title?: string) {
      const prefixCls = mergedPrefixCls.value
      let iconNode = isVueRenderable(icon)
        ? icon
        : (
            <button
              type="button"
              tabindex={-1}
              title={title}
              class={`${prefixCls}-item-link`}
            />
          )
      if (typeof icon === 'function') {
        iconNode = h(icon, { ...props })
      }
      return iconNode as VNode
    }

    const prevPage = computed(() =>
      current.value - 1 > 0 ? current.value - 1 : 0,
    )
    const nextPage = computed(() =>
      current.value + 1 < allPages.value ? current.value + 1 : allPages.value,
    )

    const jumpPrevPage = computed(() =>
      Math.max(1, current.value - (props.showLessItems ? 3 : 5)),
    )
    const jumpNextPage = computed(() =>
      Math.min(
        calculatePage(undefined, pageSize.value, mergedTotal.value),
        current.value + (props.showLessItems ? 3 : 5),
      ),
    )
    const hasPrev = computed(() => current.value > 1)
    const hasNext = computed(
      () =>
        current.value < calculatePage(undefined, pageSize.value, mergedTotal.value),
    )
    const goButton = computed(
      () => props.showQuickJumper && (props.showQuickJumper as any).goButton,
    )

    function handleChange(page: number | undefined) {
      if (typeof page !== 'undefined' && isValid(page) && !props.disabled) {
        const currentPage = calculatePage(
          undefined,
          pageSize.value,
          mergedTotal.value,
        )
        let newPage = page
        if (page > currentPage) {
          newPage = currentPage
        }
        else if (page < 1) {
          newPage = 1
        }

        if (newPage !== internalInputVal.value) {
          internalInputVal.value = newPage
        }

        setCurrent(newPage)
        props.onChange?.(newPage, pageSize.value)

        return newPage
      }

      return current.value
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
      handleChange(jumpPrevPage.value)
    }

    function jumpNextHandle() {
      handleChange(jumpNextPage.value)
    }

    function runIfEnterOrSpace(
      event: KeyboardEvent,
      callback: (...args: any[]) => void,
      ...restParams: any[]
    ) {
      if (isEnterOrSpaceKey(event)) {
        // These are `li`s acting as buttons; Space would otherwise scroll.
        event.preventDefault()
        callback(...restParams)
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

    function renderPrev(prevPage: number) {
      const itemRender = props.itemRender || defaultItemRender
      const prevPageTitle = mergedLocale.value.prev_page || 'prev page'
      const prevButton = itemRender?.(
        prevPage,
        'prev',
        getItemIcon(props.prevIcon, prevPageTitle, mergedShowTitle.value ? prevPageTitle : undefined),
      )
      return prevButton
    }

    function renderNext(nextPage: number) {
      const itemRender = props.itemRender || defaultItemRender
      const nextPageTitle = mergedLocale.value.next_page || 'next page'
      const nextButton = itemRender?.(
        nextPage,
        'next',
        getItemIcon(props.nextIcon, nextPageTitle, mergedShowTitle.value ? nextPageTitle : undefined),
      )
      return nextButton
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
      // Custom size changers may still report changes while disabled
      if (props.disabled) {
        return
      }

      // The page that keeps the first currently-visible record in view after the
      // resize — reported as `recommendPage` so callers can opt into following it.
      const preservedPage = Math.floor(((current.value - 1) * pageSize.value) / size) + 1
      const newCurrent = calculatePage(size, pageSize.value, mergedTotal.value)
      const recommendPage = newCurrent === 0 ? 1 : Math.min(preservedPage, newCurrent)

      const nextCurrent
        = current.value > newCurrent && newCurrent !== 0
          ? newCurrent
          : current.value

      setPageSize(size)
      internalInputVal.value = nextCurrent
      props.onShowSizeChange?.(current.value, size)
      setCurrent(nextCurrent)
      props.onChange?.(nextCurrent, size, { recommendPage })
    }

    const shouldDisplayQuickJumper = computed(() =>
      mergedTotal.value > pageSize.value ? props.showQuickJumper : false,
    )

    return () => {
      const {
        align,
        simple,
        showTotal,
        showLessItems,
        jumpPrevIcon,
        jumpNextIcon,
        pageSizeOptions,
        disabled,
        classNames: paginationClassNames,
        styles,
        hideOnSinglePage,
        sizeChangerRender,
        showSizeChanger: showSizeChangerProp,
        totalBoundaryShowSizeChanger,
        itemRender,
      } = toRaw(props)

      const prefixCls = mergedPrefixCls.value
      const selectPrefixCls = mergedSelectPrefixCls.value
      const locale = mergedLocale.value
      const total = mergedTotal.value
      const showTitle = mergedShowTitle.value
      const showPrevNextJumpers = mergedShowPrevNextJumpers.value
      const totalBoundary
        = totalBoundaryShowSizeChanger ?? mergedTotalBoundaryShowSizeChanger.value
      const showSizeChanger = showSizeChangerProp ?? total > totalBoundary
      const mergedItemRender = itemRender || defaultItemRender

      const { style, className } = getAttrStyleAndClass(attrs)
      const dataOrAriaAttributeProps = pickAttrs(attrs, {
        aria: true,
        data: true,
      })
      // `role` is declared as a runtime prop, so it never reaches `attrs`;
      // rc-pagination picks it from props instead.
      if (props.role != null) {
        dataOrAriaAttributeProps.role = props.role
      }

      // ================== Render ==================
      // When hideOnSinglePage is true and there is only 1 page, hide the pager
      if (hideOnSinglePage && total <= pageSize.value) {
        return null
      }

      const itemClassName = paginationClassNames?.item
      const itemStyle = styles?.item

      let prev = renderPrev(prevPage.value)
      if (isVueRenderable(prev)) {
        const prevDisabled = !hasPrev.value || !allPages.value || !!disabled
        prev = PaginationItem(
          {
            'onClick': prevHandle,
            'tabIndex': prevDisabled ? null : 0,
            'onKeyDown': runIfEnterPrev,
            'class': classNames(`${prefixCls}-prev`, itemClassName, {
              [`${prefixCls}-disabled`]: prevDisabled,
            }),
            'style': itemStyle,
            'aria-disabled': prevDisabled,
            'disabled': prevDisabled,
            'aria-label': locale?.prev_page,
          },
          prev,
        )
      }

      let next = renderNext(nextPage.value)
      if (isVueRenderable(next)) {
        const nextDisabled = !hasNext.value || !allPages.value || !!disabled

        next = PaginationItem(
          {
            'onClick': nextHandle,
            'tabIndex': nextDisabled ? null : 0,
            'onKeyDown': runIfEnterNext,
            'class': classNames(`${prefixCls}-next`, itemClassName, {
              [`${prefixCls}-disabled`]: nextDisabled,
            }),
            'style': itemStyle,
            'aria-disabled': nextDisabled,
            'disabled': nextDisabled,
            'aria-label': locale?.next_page,
          },
          next,
        )
      }

      const totalText = showTotal && (
        <li class={`${prefixCls}-total-text`}>
          {showTotal(total, [
            total === 0 ? 0 : (current.value - 1) * pageSize.value + 1,
            current.value * pageSize.value > total
              ? total
              : current.value * pageSize.value,
          ])}
        </li>
      )

      // ========================== Simple ============================
      const isReadOnly = typeof simple === 'object' ? simple.readOnly : !simple
      let gotoButton: any = goButton.value

      let simplePager: VNode | null = null
      if (simple) {
        if (goButton.value) {
          if (typeof goButton.value === 'boolean') {
            gotoButton = (
              <button
                type="button"
                disabled={disabled}
                onClick={handleGoTO}
                onKeyup={handleGoTO}
              >
                {locale?.jump_to_confirm}
              </button>
            )
          }
          else {
            gotoButton = (
              <span onClick={handleGoTO} onKeyup={handleGoTO}>
                {goButton.value}
              </span>
            )
          }

          gotoButton = (
            <li
              title={
                showTitle
                  ? `${locale?.jump_to}${current.value}/${allPages.value}`
                  : undefined
              }
              class={`${prefixCls}-simple-pager`}
            >
              {gotoButton}
            </li>
          )
        }
        simplePager = (
          <li
            title={showTitle ? `${current.value}/${allPages.value}` : undefined}
            class={classNames(`${prefixCls}-simple-pager`, itemClassName)}
            style={itemStyle}
          >
            {isReadOnly
              ? (
                  internalInputVal.value
                )
              : (
                  <input
                    type="text"
                    aria-label={locale?.jump_to}
                    value={internalInputVal.value}
                    disabled={disabled}
                    onKeydown={handleKeyDown}
                    onKeyup={handleKeyUp}
                    onChange={handleKeyUp}
                    onBlur={handleBlur}
                    size={3}
                  />
                )}
            <span class={`${prefixCls}-slash`}>/</span>
            {allPages.value}
          </li>
        )
      }

      // ====================== Normal ======================
      const pagerProps: any = {
        rootPrefixCls: prefixCls,
        onClick: handleChange,
        onKeyPress: runIfEnterOrSpace,
        showTitle,
        itemRender: mergedItemRender,
        pageLabel: locale?.page,
        page: -1,
        className: itemClassName,
        style: itemStyle,
        disabled,
      }

      const pagerList: (VNode | null)[] = []
      const pageBufferSize = showLessItems ? 1 : 2
      if (allPages.value <= 3 + pageBufferSize * 2) {
        if (!allPages.value) {
          pagerList.push(
            <Pager
              {...pagerProps}
              key="noPager"
              disabled
              page={1}
              className={`${prefixCls}-item-disabled`}
            />,
          )
        }

        for (let i = 1; i <= allPages.value; i += 1) {
          pagerList.push(
            <Pager
              {...pagerProps}
              key={i}
              page={i}
              active={current.value === i}
            />,
          )
        }
      }
      else {
        const prevItemTitle = showLessItems ? locale?.prev_3 : locale?.prev_5
        const nextItemTitle = showLessItems ? locale?.next_3 : locale?.next_5

        const jumpPrevContent = mergedItemRender(
          jumpPrevPage.value,
          'jump-prev',
          getItemIcon(jumpPrevIcon, prevItemTitle!, showTitle ? prevItemTitle : undefined),
        )
        const jumpNextContent = mergedItemRender(
          jumpNextPage.value,
          'jump-next',
          getItemIcon(jumpNextIcon, nextItemTitle!, showTitle ? nextItemTitle : undefined),
        )
        let jumpPrev = null
        let jumpNext = null

        if (showPrevNextJumpers) {
          jumpPrev = isVueRenderable(jumpPrevContent)
            ? PaginationItem(
                {
                  'key': 'prev',
                  'onClick': jumpPrevHandle,
                  'tabIndex': 0,
                  'onKeyDown': runIfEnterJumpPrev,
                  'class': classNames(`${prefixCls}-jump-prev`, {
                    [`${prefixCls}-jump-prev-custom-icon`]: isVueRenderable(jumpPrevIcon),
                  }),
                  'disabled': disabled,
                  'aria-label': prevItemTitle,
                },
                jumpPrevContent,
              )
            : null

          jumpNext = isVueRenderable(jumpNextContent)
            ? PaginationItem(
                {
                  'key': 'next',
                  'onClick': jumpNextHandle,
                  'tabIndex': 0,
                  'onKeyDown': runIfEnterJumpNext,
                  'class': classNames(`${prefixCls}-jump-next`, {
                    [`${prefixCls}-jump-next-custom-icon`]: isVueRenderable(jumpNextIcon),
                  }),
                  'disabled': disabled,
                  'aria-label': nextItemTitle,
                },
                jumpNextContent,
              )
            : null
        }
        let left = Math.max(1, current.value - pageBufferSize)
        let right = Math.min(current.value + pageBufferSize, allPages.value)

        if (current.value - 1 <= pageBufferSize) {
          right = 1 + pageBufferSize * 2
        }
        if (allPages.value - current.value <= pageBufferSize) {
          left = allPages.value - pageBufferSize * 2
        }

        const hasJumpPrev = !!jumpPrev
          && current.value - 1 >= pageBufferSize * 2
          && current.value !== 1 + 2
        const hasJumpNext = !!jumpNext
          && allPages.value - current.value >= pageBufferSize * 2
          && current.value !== allPages.value - 2

        if (!showLessItems && hasJumpPrev && right !== allPages.value) {
          left += 1
        }
        if (!showLessItems && hasJumpNext && left !== 1) {
          right -= 1
        }

        for (let i = left; i <= right; i += 1) {
          pagerList.push(
            <Pager
              {...pagerProps}
              key={i}
              page={i}
              active={current.value === i}
            />,
          )
        }

        if (hasJumpPrev) {
          if (pagerList[0]) {
            pagerList[0] = cloneElement(pagerList[0], {
              className: classNames(
                `${prefixCls}-item-after-jump-prev`,
                pagerList[0].props?.className,
              ),
            })
          }
          pagerList.unshift(jumpPrev)
        }

        if (hasJumpNext) {
          const lastOne = pagerList[pagerList.length - 1]
          if (lastOne) {
            pagerList[pagerList.length - 1] = cloneElement(lastOne, {
              className: classNames(
                `${prefixCls}-item-before-jump-next`,
                lastOne.props?.className,
              ),
            })
          }
          pagerList.push(jumpNext)
        }

        if (left !== 1) {
          pagerList.unshift(<Pager {...pagerProps} key={1} page={1} />)
        }
        if (right !== allPages.value) {
          pagerList.push(
            <Pager
              {...pagerProps}
              key={allPages.value}
              page={allPages.value}
            />,
          )
        }
      }

      const cls = classNames(prefixCls, props.className, className, {
        [`${prefixCls}-start`]: align === 'start',
        [`${prefixCls}-center`]: align === 'center',
        [`${prefixCls}-end`]: align === 'end',
        [`${prefixCls}-simple`]: simple,
        [`${prefixCls}-disabled`]: disabled,
      })

      return (
        <ul
          ref={paginationRef}
          class={cls}
          style={style}
          aria-disabled={disabled || undefined}
          {...dataOrAriaAttributeProps}
        >
          {totalText}
          {prev}
          {simple ? simplePager : pagerList}
          {next}
          <Options
            locale={locale}
            rootPrefixCls={prefixCls}
            disabled={disabled}
            selectPrefixCls={selectPrefixCls}
            changeSize={changePageSize}
            pageSizeOptions={pageSizeOptions}
            pageSize={pageSize.value}
            quickGo={shouldDisplayQuickJumper.value ? handleChange : undefined}
            goButton={gotoButton}
            showSizeChanger={showSizeChanger}
            sizeChangerRender={sizeChangerRender}
          />
        </ul>
      )
    }
  },
  { name: 'VCPagination', inheritAttrs: false },
)

export default Pagination
