export function getRealPlacement(placement: string | undefined, rtl: boolean) {
  if (placement === undefined) {
    return rtl ? 'bottomRight' : 'bottomLeft'
  }
  return placement
}

/**
 * Get the item the mouse goes to when it moves straight from one item to another one of the
 * same container. Its `mouseenter` follows this `mouseleave` at once, so clearing the hover
 * state in between only costs a render that is never painted.
 */
export function getEnteredSibling(
  event: MouseEvent,
  item: 'td' | 'li',
  container: 'tbody' | 'ul',
): Element | null {
  const { currentTarget, relatedTarget } = event
  if (!(currentTarget instanceof Element) || !(relatedTarget instanceof Element)) {
    return null
  }

  const next = relatedTarget.closest(item)
  return next && next !== currentTarget && next.closest(container) === currentTarget.closest(container)
    ? next
    : null
}

/** Whether the mouse goes straight to another cell which will set its own hover date */
export function isEnteringEnabledCell(event: MouseEvent, cellPrefixCls: string): boolean {
  const next = getEnteredSibling(event, 'td', 'tbody')
  return !!next && next.classList.contains(cellPrefixCls) && !next.classList.contains(`${cellPrefixCls}-disabled`)
}
