import type { CSSProperties } from 'vue'

export interface PaginationItemProps {
  'key'?: string | number
  'class'?: any
  'style'?: CSSProperties
  'title'?: string
  'disabled'?: boolean
  'tabIndex'?: number | null
  'onClick'?: (event: MouseEvent) => void
  'onKeyDown'?: (event: KeyboardEvent) => void
  'aria-label'?: string
  'aria-current'?: 'page'
  'aria-disabled'?: boolean
}

function isDisabledValue(value: unknown) {
  return value === '' || !!value
}

export function hasNativeActivation(target: EventTarget | null) {
  const element = target as HTMLElement | null
  return (
    element?.tagName === 'BUTTON'
    || (element?.tagName === 'A' && element.hasAttribute('href'))
  )
}

/** `elementProps` are the ones of what is rendered in the item. */
export function isControlDisabled(props: PaginationItemProps, elementProps: Record<string, any> = {}) {
  return !!(
    props.disabled
    || props['aria-disabled'] === true
    || isDisabledValue(elementProps.disabled)
  )
}

/** What is left for the list item once its control has the semantics. */
export function getItemProps(props: PaginationItemProps) {
  const {
    disabled: _disabled,
    onClick: _onClick,
    onKeyDown: _onKeyDown,
    tabIndex: _tabIndex,
    'aria-label': _ariaLabel,
    'aria-current': _ariaCurrent,
    'aria-disabled': _ariaDisabled,
    ...restProps
  } = props
  return restProps
}

/** Semantics of a list item that is the control itself. */
export function getDelegatedAttrs(props: PaginationItemProps, controlDisabled: boolean) {
  return {
    'tabindex': controlDisabled || props.tabIndex == null ? -1 : props.tabIndex,
    'aria-label': props['aria-label'],
    'aria-current': props['aria-current'],
    'aria-disabled': controlDisabled || undefined,
  }
}

/** Semantics of an element in the item that is the control. */
export function getControlAttrs(tag: string, elementProps: Record<string, any>, props: PaginationItemProps, controlDisabled: boolean) {
  const tabIndexKey = 'tabIndex' in elementProps ? 'tabIndex' : 'tabindex'
  return {
    'role': elementProps.href == null ? 'button' : undefined,
    'aria-label': elementProps['aria-label'] ?? props['aria-label'],
    'aria-current': props['aria-current'],
    'aria-disabled': controlDisabled || undefined,
    [tabIndexKey]: controlDisabled || props.tabIndex == null ? -1 : 0,
    ...(tag === 'button'
      ? { type: elementProps.type ?? 'button', disabled: controlDisabled }
      : {}),
  }
}
